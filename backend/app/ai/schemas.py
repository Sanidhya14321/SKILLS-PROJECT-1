from pydantic import BaseModel, Field


class CandidateProfile(BaseModel):
    name: str = "Unknown"
    email: str | None = None
    phone: str | None = None
    linkedin_url: str | None = None
    current_title: str | None = None
    current_company: str | None = None
    skills: list[str] = Field(default_factory=list)
    experience: list[str] = Field(default_factory=list)
    education: list[str] = Field(default_factory=list)
    seniority_level: str | None = None
    location: str | None = None
    expected_salary: float | None = None
    summary: str | None = None


class MatchReport(BaseModel):
    score: int
    strengths: list[str]
    gaps: list[str]
    recommendation: str
    suggested_interview_questions: list[str]


class EmailMessageDraft(BaseModel):
    subject: str
    body: str
    send_delay_days: int


class EmailSequenceDraft(BaseModel):
    messages: list[EmailMessageDraft]
