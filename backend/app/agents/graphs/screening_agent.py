from __future__ import annotations

from app.ai.chains import extract_cv_chain, score_candidate_chain


async def run_screening(candidate_id: str, job_id: str, cv_text: str, job_description: str, requirements: str | None) -> list[dict]:
    events = [{"type": "node_start", "node": "extract_cv_node"}]
    profile = extract_cv_chain(cv_text)
    events.append({"type": "node_complete", "node": "extract_cv_node", "profile": profile.model_dump()})
    events.append({"type": "node_start", "node": "score_match_node"})
    report = score_candidate_chain(profile, job_description, requirements)
    events.append({"type": "node_complete", "node": "score_match_node", "match_report": report.model_dump()})
    events.append({"type": "node_start", "node": "generate_questions_node"})
    events.append({"type": "node_complete", "node": "generate_questions_node", "questions": report.suggested_interview_questions})
    events.append({"type": "node_complete", "node": "save_results_node", "candidate_id": candidate_id, "job_id": job_id})
    return events
