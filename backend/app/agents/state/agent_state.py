from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class AgentState:
    task: str
    messages: list[dict[str, Any]] = field(default_factory=list)
    iteration_count: int = 0
    human_feedback: str | None = None
    candidate_drafts: list[dict[str, Any]] = field(default_factory=list)
    approved_candidates: list[dict[str, Any]] = field(default_factory=list)
    source_used: str | None = None
    answer: str | None = None
