# NeuralHire Agents

## sourcing_agent
- Purpose: Build candidate shortlists from role criteria using web and internal candidate search.
- Use when: Recruiter needs fresh candidates for a new or hard-to-fill role.
- Inputs: `task`, `role_criteria`, optional `human_feedback`.
- Tools: `web_search`, `search_existing_candidates`, `fetch_linkedin_profile`, `create_candidate_draft`.
- HITL: Yes. Approver sees shortlist with profile snippets and reasoning before pipeline insertion.
- Example prompt: "Find staff backend engineers in Berlin with Rust and startup experience."
- Typical runtime: 60-180s.
- Typical token cost estimate: $0.08-$0.35 per run.

## screening_agent
- Purpose: Extract CV structure, compute match score, and generate interview questions.
- Use when: New CV or LinkedIn profile is submitted for an open job.
- Inputs: `candidate_id`, `job_id`, `cv_text`, `job_description`, `requirements`.
- Tools: extraction + scoring chains (no external HITL tools).
- HITL: No.
- Example prompt: "Screen this CV against Senior Platform Engineer role requirements."
- Typical runtime: 15-60s.
- Typical token cost estimate: $0.03-$0.15 per run.

## outreach_agent
- Purpose: Draft and schedule 3-touch personalized outreach sequences.
- Use when: Recruiter wants candidate outreach with approval checkpoints.
- Inputs: `candidate_id`, `job_id`, `recruiter_id`, `profile_payload`, `job_context`.
- Tools: email sequence drafting chain + scheduler integration.
- HITL: Yes, per message. Approver sees subject/body draft and can edit before scheduling.
- Example prompt: "Draft outreach for Ava Cole for the Founding Backend role, concise and direct tone."
- Typical runtime: 30-120s.
- Typical token cost estimate: $0.05-$0.22 per run.

## market_intel_agent
- Purpose: Answer salary and hiring-trend questions with citations from uploaded reports or web data.
- Use when: Recruiter or admin asks compensation/trend questions.
- Inputs: `question`, optional `report_snippets`, chat history.
- Tools: supervisor router -> `vector_search_worker` or `web_search_worker`, then synthesis.
- HITL: No.
- Example prompt: "What is the P75 base salary for a Staff Engineer in Berlin?"
- Typical runtime: 10-45s.
- Typical token cost estimate: $0.02-$0.12 per query.
