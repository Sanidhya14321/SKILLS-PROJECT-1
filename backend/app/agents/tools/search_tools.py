from __future__ import annotations


async def web_search(query: str) -> list[dict]:
    return [{"title": f"Result for {query}", "url": "https://example.com", "snippet": "Candidate profile match"}]


async def search_existing_candidates(criteria: str) -> list[dict]:
    return [{"id": "local-1", "name": "Existing Candidate", "criteria": criteria}]


async def fetch_linkedin_profile(url: str) -> dict:
    return {"linkedin_url": url, "name": "Public Profile", "headline": "Senior Engineer"}


async def create_candidate_draft(profile_data: dict) -> dict:
    return {"status": "draft", **profile_data}
