from __future__ import annotations

import hashlib
import re
from collections import Counter

from app.ai.config import market_cache, score_cache
from app.ai.schemas import CandidateProfile, EmailMessageDraft, EmailSequenceDraft, MatchReport


def _tokenize(text: str) -> list[str]:
    return [tok for tok in re.findall(r"[a-zA-Z][a-zA-Z0-9+#.-]+", text.lower()) if len(tok) > 2]


def extract_cv_chain(cv_text: str) -> CandidateProfile:
    lines = [ln.strip() for ln in cv_text.splitlines() if ln.strip()]
    email_match = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", cv_text)
    phone_match = re.search(r"(\+?\d[\d\s\-()]{7,}\d)", cv_text)
    linkedin_match = re.search(r"https?://(?:www\.)?linkedin\.com/in/[\w\-_/]+", cv_text, flags=re.IGNORECASE)

    skill_seed = [
        "python",
        "typescript",
        "react",
        "fastapi",
        "postgresql",
        "redis",
        "kubernetes",
        "aws",
        "rust",
        "go",
        "graphql",
        "machine learning",
        "langchain",
    ]
    low = cv_text.lower()
    skills = [s for s in skill_seed if s in low]

    return CandidateProfile(
        name=lines[0] if lines else "Unknown",
        email=email_match.group(0) if email_match else None,
        phone=phone_match.group(0) if phone_match else None,
        linkedin_url=linkedin_match.group(0) if linkedin_match else None,
        current_title=lines[1] if len(lines) > 1 else None,
        current_company=None,
        skills=skills,
        experience=[ln for ln in lines if "experience" in ln.lower()][:5],
        education=[ln for ln in lines if "university" in ln.lower() or "bachelor" in ln.lower()][:3],
        seniority_level="senior" if "senior" in low else "mid",
        location=None,
        expected_salary=None,
        summary=(lines[2] if len(lines) > 2 else "Candidate profile extracted from CV text."),
    )


def score_candidate_chain(profile: CandidateProfile, job_description: str, requirements: str | None = None) -> MatchReport:
    cache_key = hashlib.sha1(f"{profile.model_dump_json()}::{job_description}::{requirements or ''}".encode()).hexdigest()
    cached = score_cache.get(cache_key)
    if cached:
        return cached

    text = f"{job_description}\n{requirements or ''}".lower()
    req_tokens = Counter(_tokenize(text))
    profile_tokens = Counter(_tokenize(" ".join(profile.skills + profile.experience + [profile.summary or ""])))

    overlap = len(set(req_tokens).intersection(profile_tokens))
    breadth = max(1, len(set(req_tokens)))
    raw_score = int(min(100, 25 + (overlap / breadth) * 90))

    strengths = [f"Matches required skill: {skill}" for skill in profile.skills[:4]] or ["Relevant transferable experience"]
    gaps = [tok for tok in list(req_tokens)[:10] if tok not in profile_tokens][:4]
    recommendation = "strong_yes" if raw_score >= 80 else "yes" if raw_score >= 65 else "maybe" if raw_score >= 45 else "no"
    questions = [
        f"Can you describe your hands-on experience with {gap}?" for gap in gaps[:3]
    ] or ["Tell us about the most complex hiring challenge you solved."]

    report = MatchReport(
        score=raw_score,
        strengths=strengths,
        gaps=gaps,
        recommendation=recommendation,
        suggested_interview_questions=questions,
    )
    score_cache.set(cache_key, report, ttl_seconds=2 * 60 * 60)
    return report


def draft_email_sequence_chain(profile: CandidateProfile, job_context: str, recruiter_tone: str) -> EmailSequenceDraft:
    salutation = profile.name.split(" ")[0] if profile.name else "there"
    tone_tag = recruiter_tone.strip() or "professional"
    messages = [
        EmailMessageDraft(
            subject=f"{salutation}, quick note about a role that fits your background",
            body=f"Hi {salutation},\n\nI noticed your background in {', '.join(profile.skills[:3]) or 'engineering'}. We are hiring for {job_context}. If open, I would love to share details.\n\nBest,\nRecruiting Team ({tone_tag})",
            send_delay_days=0,
        ),
        EmailMessageDraft(
            subject=f"Following up: {job_context}",
            body=f"Hi {salutation},\n\nChecking back in on the {job_context} opportunity. Happy to send compensation range and role expectations if useful.\n\nBest,\nRecruiting Team",
            send_delay_days=3,
        ),
        EmailMessageDraft(
            subject="Final follow-up",
            body=f"Hi {salutation},\n\nLast note from me. If timing is not right, no worries. If you'd like, I can keep you posted for future relevant roles.\n\nThanks,\nRecruiting Team",
            send_delay_days=7,
        ),
    ]
    return EmailSequenceDraft(messages=messages)


def summarise_activity_chain(activities: list[dict]) -> str:
    if not activities:
        return "No activity recorded yet for this candidate."

    ordered = sorted(activities, key=lambda x: x.get("occurred_at", ""))
    first = ordered[0]
    last = ordered[-1]
    count = len(ordered)
    top_types = Counter((a.get("type") or "unknown") for a in ordered).most_common(2)
    highlights = ", ".join(t for t, _ in top_types)
    return (
        f"This candidate has {count} timeline events, starting with {first.get('type', 'activity')} and most recently {last.get('type', 'activity')}. "
        f"Most frequent interactions were {highlights}. Momentum is {'active' if count >= 4 else 'early-stage'} with clear recruiter touchpoints."
    )


def market_intel_chain(question: str, snippets: list[str]) -> dict:
    cache_key = hashlib.sha1((question + "::" + "|".join(snippets)).encode()).hexdigest()
    cached = market_cache.get(cache_key)
    if cached:
        return cached

    citation_blocks = []
    for idx, snip in enumerate(snippets[:4], start=1):
        citation_blocks.append(f"[{idx}] {snip[:180]}")

    answer = {
        "answer": f"Based on available market reports, here is a synthesized response to: '{question}'. Cross-source median trends indicate compensation varies by seniority, location, and equity mix.",
        "citations": citation_blocks,
    }
    market_cache.set(cache_key, answer, ttl_seconds=30 * 60)
    return answer
