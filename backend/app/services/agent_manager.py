from __future__ import annotations

import asyncio
import time
from collections import defaultdict
from dataclasses import dataclass
from typing import Any
from uuid import uuid4


@dataclass
class AgentConfig:
    name: str
    max_concurrent: int
    timeout_seconds: int
    requires_hitl: bool


class AgentRegistry:
    def __init__(self) -> None:
        self._agents: dict[str, AgentConfig] = {}

    def register(self, config: AgentConfig) -> None:
        self._agents[config.name] = config

    def list(self) -> list[AgentConfig]:
        return list(self._agents.values())

    def get(self, name: str) -> AgentConfig:
        return self._agents[name]


class TaskRouter:
    def route(self, task: str) -> str:
        low = task.lower()
        if any(k in low for k in ["source", "find candidate", "find engineers"]):
            return "sourcing_agent"
        if any(k in low for k in ["screen", "cv", "resume"]):
            return "screening_agent"
        if any(k in low for k in ["outreach", "email", "cold"]):
            return "outreach_agent"
        return "market_intel_agent"


class AgentSessionManager:
    def __init__(self, registry: AgentRegistry) -> None:
        self.registry = registry
        self.running_counts: dict[str, int] = defaultdict(int)
        self.sessions: dict[str, dict[str, Any]] = {}

    def can_start(self, agent_name: str) -> bool:
        cfg = self.registry.get(agent_name)
        return self.running_counts[agent_name] < cfg.max_concurrent

    async def run_with_timeout(self, agent_name: str, coro):
        cfg = self.registry.get(agent_name)
        if not self.can_start(agent_name):
            raise RuntimeError(f"Concurrency limit reached for {agent_name}")

        session_id = str(uuid4())
        self.running_counts[agent_name] += 1
        started = time.time()
        self.sessions[session_id] = {"agent": agent_name, "status": "running", "started_at": started}
        try:
            async with asyncio.timeout(cfg.timeout_seconds):
                result = await coro
                self.sessions[session_id].update({"status": "completed", "result": result})
                return session_id, result
        except TimeoutError as exc:
            self.sessions[session_id].update({"status": "timeout"})
            raise RuntimeError(f"{agent_name} timed out") from exc
        finally:
            self.running_counts[agent_name] -= 1
            self.sessions[session_id]["duration_seconds"] = round(time.time() - started, 3)


agent_registry = AgentRegistry()
agent_registry.register(AgentConfig("sourcing_agent", max_concurrent=3, timeout_seconds=600, requires_hitl=True))
agent_registry.register(AgentConfig("screening_agent", max_concurrent=10, timeout_seconds=120, requires_hitl=False))
agent_registry.register(AgentConfig("outreach_agent", max_concurrent=5, timeout_seconds=300, requires_hitl=True))
agent_registry.register(AgentConfig("market_intel_agent", max_concurrent=8, timeout_seconds=180, requires_hitl=False))

agent_router = TaskRouter()
agent_session_manager = AgentSessionManager(agent_registry)
