---
name: agent-manager
description: >
  Manages the full lifecycle of AI agents — registration, routing, session management,
  thread persistence, concurrency, rate limiting, monitoring, and multi-agent orchestration.
  Trigger this skill when the user says "manage multiple agents", "agent registry",
  "route tasks to agents", "agent pool", "agent lifecycle management", "track agent sessions",
  "agent dashboard", "monitor agent runs", "multi-agent coordination", "agent as a service",
  "expose agents via API", "agent queue", "agent timeout and retry", or any request to
  build infrastructure that manages, coordinates, or monitors AI agents at scale.
  Consumes langgraph (for agent graphs) and langchain (for chains), integrates with
  workflow-generator (for async dispatch), mcp-creator (for tool provision), and
  app-integration (for frontend wiring). Always use this skill for agent infrastructure.
---

# Agent Manager Skill

Builds the **infrastructure layer** that makes AI agents production-ready:
registry, routing, session management, concurrency, observability, and a management API.

This skill sits ABOVE `langgraph` and `langchain` — it manages INSTANCES of those agents,
not the graph logic itself.

---

## Step 1: Identify Management Requirements

| Requirement | Questions |
|---|---|
| **Scale** | How many concurrent agent sessions? (1–10 / 10–100 / 100+) |
| **Agent types** | How many distinct agent graphs/chains? |
| **Session length** | Short (seconds) / Long-running (minutes/hours) / Persistent (days) |
| **HITL** | Does any agent need human approval mid-run? |
| **Priority** | Queue with priority levels? |
| **Monitoring** | Just logs, or a live dashboard? |
| **Multi-tenant** | Per-user isolation or shared agent pool? |

---

## Step 2: Project Structure

```
agent_manager/
  __init__.py
  registry.py           # Agent registration and lookup
  router.py             # Classify task → select agent
  session_manager.py    # Thread lifecycle: create, resume, terminate
  queue_manager.py      # Priority queue + concurrency limits
  monitor.py            # Run tracking, metrics, alerting
  middleware.py         # Auth, rate-limiting, HITL gate
  api/
    __init__.py
    routes.py           # /agents/* management endpoints
    schemas.py          # Request/response models
    websocket.py        # Live agent output streaming
  dashboard/
    metrics.py          # Prometheus metrics
    health.py           # Health check endpoint
  storage/
    models.py           # SQLAlchemy: AgentRun, AgentSession, AgentEvent
    repository.py       # DB operations for agent state
```

---

## Step 3: Agent Registry

```python
# agent_manager/registry.py
from dataclasses import dataclass, field
from typing import Callable, Any
from langgraph.graph.state import CompiledStateGraph

@dataclass
class AgentDefinition:
    name: str                          # Unique identifier: "crm_agent", "research_agent"
    description: str                   # What this agent does — used by router
    graph: CompiledStateGraph          # The compiled LangGraph graph
    capabilities: list[str]            # ["crm", "web_search", "code_gen"]
    max_concurrent: int = 5            # Max simultaneous sessions
    timeout_seconds: int = 300         # Kill if runs longer than this
    requires_hitl: bool = False        # Needs human approval step?
    initial_state: Callable[[], dict] = field(default=lambda: {
        "messages": [], "iteration_count": 0, "tool_results": [],
        "final_answer": None, "error": None, "human_feedback": None, "metadata": {}
    })

class AgentRegistry:
    """Central registry for all available agents."""

    _agents: dict[str, AgentDefinition] = {}

    @classmethod
    def register(cls, agent: AgentDefinition):
        cls._agents[agent.name] = agent

    @classmethod
    def get(cls, name: str) -> AgentDefinition:
        if name not in cls._agents:
            raise ValueError(f"Agent '{name}' not registered. Available: {list(cls._agents)}")
        return cls._agents[name]

    @classmethod
    def list_all(cls) -> list[AgentDefinition]:
        return list(cls._agents.values())

    @classmethod
    def find_capable(cls, capability: str) -> list[AgentDefinition]:
        return [a for a in cls._agents.values() if capability in a.capabilities]

# Register all agents at startup (agents/startup.py)
def register_all_agents():
    from agents.graphs.react_agent import build_react_agent
    from agents.graphs.supervisor import build_supervisor_graph
    from agents.tools import crm_tools, search_tools, code_tools

    AgentRegistry.register(AgentDefinition(
        name="crm_agent",
        description="Manages CRM data: search, create, update contacts, deals, and leads",
        graph=build_react_agent(tools=[crm_tools.search_crm, crm_tools.create_crm_contact]),
        capabilities=["crm", "data_management"],
        max_concurrent=10,
        timeout_seconds=120,
    ))

    AgentRegistry.register(AgentDefinition(
        name="research_agent",
        description="Researches topics using web search and document retrieval",
        graph=build_react_agent(tools=[search_tools.web_search, search_tools.semantic_search]),
        capabilities=["research", "web_search", "rag"],
        max_concurrent=5,
        timeout_seconds=300,
    ))
```

---

## Step 4: Intelligent Task Router

```python
# agent_manager/router.py
from langchain_core.prompts import ChatPromptTemplate
from ai.config import get_fast_llm
from agent_manager.registry import AgentRegistry
import json

ROUTER_PROMPT = """You are a task router. Given a user task, select the best agent.

Available agents:
{agent_list}

Task: {task}

Respond with JSON only: {{"agent_name": "<name>", "confidence": 0.0-1.0, "reasoning": "<why>"}}
If no agent is suitable, use {{"agent_name": "general_agent", "confidence": 0.5, "reasoning": "..."}}"""

class TaskRouter:
    def __init__(self):
        self.llm = get_fast_llm()

    async def route(self, task: str, preferred_agent: str = None) -> str:
        """Select the best agent for a given task."""

        # Explicit override
        if preferred_agent and preferred_agent in [a.name for a in AgentRegistry.list_all()]:
            return preferred_agent

        # Build agent list for prompt
        agents_summary = "\n".join([
            f"- {a.name}: {a.description} [capabilities: {', '.join(a.capabilities)}]"
            for a in AgentRegistry.list_all()
        ])

        prompt = ChatPromptTemplate.from_template(ROUTER_PROMPT)
        chain = prompt | self.llm

        response = await chain.ainvoke({"agent_list": agents_summary, "task": task})

        try:
            decision = json.loads(response.content)
            agent_name = decision["agent_name"]
            # Validate agent exists
            AgentRegistry.get(agent_name)
            return agent_name
        except (json.JSONDecodeError, ValueError):
            return "general_agent"  # Safe fallback
```

---

## Step 5: Session Manager

```python
# agent_manager/session_manager.py
import asyncio
from uuid import uuid4
from datetime import datetime, timedelta
from agent_manager.registry import AgentRegistry
from agent_manager.storage.repository import AgentRunRepository

class AgentSessionManager:
    """Manages the full lifecycle of agent runs."""

    _active_sessions: dict[str, asyncio.Task] = {}

    async def create_session(
        self,
        agent_name: str,
        task: str,
        user_id: str,
        session_id: str = None,
        priority: int = 1,
        metadata: dict = None,
    ) -> str:
        session_id = session_id or str(uuid4())
        agent_def = AgentRegistry.get(agent_name)

        # Check concurrency limit
        active_count = await AgentRunRepository.count_active(agent_name)
        if active_count >= agent_def.max_concurrent:
            # Queue it instead of running immediately
            await self._enqueue(session_id, agent_name, task, user_id, priority)
            return session_id

        # Record run start
        await AgentRunRepository.create({
            "id": session_id,
            "agent_name": agent_name,
            "user_id": user_id,
            "task": task,
            "status": "running",
            "started_at": datetime.utcnow(),
            "metadata": metadata or {},
        })

        return session_id

    async def run_streaming(self, session_id: str, agent_name: str, task: str):
        """Stream agent events — yields SSE-compatible dicts."""
        agent_def = AgentRegistry.get(agent_name)
        config = {"configurable": {"thread_id": session_id}}
        state = agent_def.initial_state()
        state["messages"] = [{"role": "user", "content": task}]
        state["task"] = task

        try:
            async with asyncio.timeout(agent_def.timeout_seconds):
                async for event in agent_def.graph.astream_events(state, config=config, version="v2"):
                    event_data = self._format_event(event)
                    if event_data:
                        await AgentRunRepository.append_event(session_id, event_data)
                        yield event_data

            await AgentRunRepository.update_status(session_id, "completed")

        except asyncio.TimeoutError:
            await AgentRunRepository.update_status(session_id, "timeout")
            yield {"type": "error", "content": f"Agent timed out after {agent_def.timeout_seconds}s"}

        except Exception as e:
            await AgentRunRepository.update_status(session_id, "failed", error=str(e))
            yield {"type": "error", "content": f"Agent error: {str(e)}"}

    def _format_event(self, event: dict) -> dict | None:
        kind = event.get("event")
        if kind == "on_chat_model_stream":
            chunk = event["data"]["chunk"].content
            return {"type": "token", "content": chunk} if chunk else None
        elif kind == "on_tool_start":
            return {"type": "tool_start", "tool": event["name"], "input": event["data"].get("input")}
        elif kind == "on_tool_end":
            return {"type": "tool_end", "tool": event["name"]}
        elif kind == "on_chain_end" and event["name"] == "LangGraph":
            return {"type": "done", "output": event["data"].get("output")}
        return None

    async def terminate(self, session_id: str):
        task = self._active_sessions.get(session_id)
        if task:
            task.cancel()
        await AgentRunRepository.update_status(session_id, "terminated")

    async def resume_hitl(self, session_id: str, agent_name: str, human_input: str):
        """Resume an agent paused for human approval."""
        agent_def = AgentRegistry.get(agent_name)
        config = {"configurable": {"thread_id": session_id}}
        await agent_def.graph.aupdate_state(config, {"human_feedback": human_input})
        # Caller should then call run_streaming again with the same session_id
```

---

## Step 6: Database Models

```python
# agent_manager/storage/models.py
from sqlalchemy import Column, String, JSON, DateTime, Integer, Enum, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base
import enum

class RunStatus(str, enum.Enum):
    QUEUED = "queued"
    RUNNING = "running"
    WAITING_HITL = "waiting_hitl"
    COMPLETED = "completed"
    FAILED = "failed"
    TIMEOUT = "timeout"
    TERMINATED = "terminated"

class AgentRun(Base):
    __tablename__ = "agent_runs"
    id = Column(UUID, primary_key=True)
    agent_name = Column(String(100), nullable=False, index=True)
    user_id = Column(UUID, ForeignKey("users.id"), nullable=False, index=True)
    task = Column(Text, nullable=False)
    status = Column(Enum(RunStatus), default=RunStatus.QUEUED, index=True)
    priority = Column(Integer, default=1)
    started_at = Column(DateTime)
    completed_at = Column(DateTime)
    error = Column(Text)
    final_answer = Column(Text)
    token_count = Column(Integer, default=0)
    tool_calls_count = Column(Integer, default=0)
    metadata = Column(JSON, default=dict)
    # created_at, updated_at via Base mixin

class AgentEvent(Base):
    __tablename__ = "agent_events"
    id = Column(UUID, primary_key=True)
    run_id = Column(UUID, ForeignKey("agent_runs.id"), nullable=False, index=True)
    event_type = Column(String(50))        # token | tool_start | tool_end | done | error
    content = Column(JSON)
    occurred_at = Column(DateTime)
```

---

## Step 7: Management API

```python
# agent_manager/api/routes.py
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
import json

router = APIRouter(prefix="/api/v1/agents")
session_mgr = AgentSessionManager()
router_svc = TaskRouter()

@router.get("/")
async def list_agents():
    """List all registered agents and their capabilities."""
    return {"agents": [
        {"name": a.name, "description": a.description,
         "capabilities": a.capabilities, "requires_hitl": a.requires_hitl}
        for a in AgentRegistry.list_all()
    ]}

@router.post("/run")
async def run_agent(body: RunRequest, user=Depends(get_current_user)):
    """Auto-route task to best agent and stream response."""
    agent_name = await router_svc.route(body.task, body.preferred_agent)
    session_id = await session_mgr.create_session(
        agent_name, body.task, str(user.id),
        session_id=body.session_id, priority=body.priority
    )

    async def event_stream():
        async for event in session_mgr.run_streaming(session_id, agent_name, body.task):
            yield f"data: {json.dumps({**event, 'session_id': session_id})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream",
                             headers={"X-Session-ID": session_id})

@router.get("/runs")
async def list_runs(status: str = None, user=Depends(get_current_user)):
    """List agent runs for the current user."""
    return await AgentRunRepository.list_for_user(str(user.id), status=status)

@router.get("/runs/{session_id}")
async def get_run(session_id: str, user=Depends(get_current_user)):
    run = await AgentRunRepository.get(session_id)
    events = await AgentRunRepository.get_events(session_id)
    return {"run": run, "events": events}

@router.post("/runs/{session_id}/resume")
async def resume_run(session_id: str, body: ResumeRequest, user=Depends(get_current_user)):
    """Resume a HITL-paused agent run."""
    run = await AgentRunRepository.get(session_id)
    await session_mgr.resume_hitl(session_id, run["agent_name"], body.feedback)
    return {"status": "resumed", "session_id": session_id}

@router.delete("/runs/{session_id}")
async def terminate_run(session_id: str, user=Depends(get_current_user)):
    await session_mgr.terminate(session_id)
    return {"status": "terminated"}

@router.get("/metrics")
async def get_metrics(user=Depends(require_admin)):
    """Agent performance dashboard metrics."""
    return await AgentRunRepository.get_aggregate_metrics()
```

---

## Step 8: Frontend Agent Dashboard Components

```tsx
// components/AgentRunner.tsx — Universal agent chat interface
const AgentRunner = ({ task, agentName }: Props) => {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [sessionId, setSessionId] = useState<string>();
  const [status, setStatus] = useState<'idle'|'running'|'waiting'|'done'>('idle');

  const runAgent = async () => {
    setStatus('running');
    const response = await fetch('/api/v1/agents/run', {
      method: 'POST',
      body: JSON.stringify({ task, preferred_agent: agentName }),
    });
    setSessionId(response.headers.get('X-Session-ID'));

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = decoder.decode(value).split('\n');
      for (const line of lines) {
        if (!line.startsWith('data: ') || line === 'data: [DONE]') continue;
        const event = JSON.parse(line.slice(6));
        setEvents(prev => [...prev, event]);
        if (event.type === 'done') setStatus('done');
      }
    }
  };

  return (
    <div className="agent-runner">
      <EventTimeline events={events} status={status} />
      <ToolCallVisualizer events={events.filter(e => e.type === 'tool_start')} />
      {status === 'waiting' && <HITLApprovalPanel sessionId={sessionId} />}
    </div>
  );
};

// components/AgentDashboard.tsx — Monitor all agent runs
const AgentDashboard = () => {
  const { data: runs } = useQuery(['agent-runs'], () => api.get('/api/v1/agents/runs'));
  const { data: metrics } = useQuery(['agent-metrics'], () => api.get('/api/v1/agents/metrics'));
  // Render: active runs table, success/failure rate charts, avg duration, token usage
};
```

---

## Step 9: Startup Registration

```python
# app/startup.py — called in FastAPI lifespan
async def startup():
    from agent_manager.registry import register_all_agents
    from agents.checkpointers.postgres_checkpointer import get_checkpointer

    # Register all agents
    register_all_agents()

    # Pre-warm checkpointer connection pool
    await get_checkpointer()

    print(f"✅ Agent Manager ready. Registered agents: {[a.name for a in AgentRegistry.list_all()]}")
```

---

## Handoff

```
## Agent Manager Handoff
- **Registered agents**: [list names + capabilities]
- **Router**: LLM-based task routing ✅
- **Session persistence**: Postgres (AgentRun + AgentEvent tables) ✅
- **Concurrency limits**: Per-agent max_concurrent enforced ✅
- **HITL support**: interrupt_before + resume endpoint ✅
- **Timeout guard**: Per-agent timeout_seconds ✅
- **Streaming**: SSE via /api/v1/agents/run ✅
- **Dashboard API**: /api/v1/agents/metrics ✅
- **Frontend**: AgentRunner + AgentDashboard components ✅
- **Next steps**:
  - dockerfile-generator → containerize agent workers separately
  - unit-integration-tester → mock graph + test session lifecycle
  - workflow-generator → dispatch long agent runs as background jobs
```
