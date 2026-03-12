from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Callable

EventHandler = Callable[[dict[str, Any]], None]


@dataclass
class DomainEvent:
    name: str
    payload: dict[str, Any]
    occurred_at: datetime


class EventBus:
    def __init__(self) -> None:
        self._subscribers: dict[str, list[EventHandler]] = defaultdict(list)

    def subscribe(self, event_name: str, handler: EventHandler) -> None:
        self._subscribers[event_name].append(handler)

    def emit(self, event_name: str, payload: dict[str, Any]) -> DomainEvent:
        event = DomainEvent(name=event_name, payload=payload, occurred_at=datetime.utcnow())
        for handler in self._subscribers.get(event_name, []):
            handler(payload)
        return event


event_bus = EventBus()
