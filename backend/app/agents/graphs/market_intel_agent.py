from __future__ import annotations

from app.ai.chains import market_intel_chain


async def run_market_intel(question: str, snippets: list[str]) -> list[dict]:
    route = "vector_search_worker"
    if any(word in question.lower() for word in ["latest", "today", "current", "real-time"]):
        route = "web_search_worker"
    result = market_intel_chain(question, snippets)
    return [
        {"type": "supervisor_route", "worker": route},
        {"type": "worker_result", "worker": route, "payload": snippets[:5]},
        {"type": "synthesis_worker", "answer": result["answer"], "citations": result["citations"]},
    ]
