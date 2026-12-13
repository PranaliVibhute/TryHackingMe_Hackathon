from typing import List, Optional, Literal
from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    raw_text: str = Field(..., min_length=3, description="Raw client message or inquiry")
    project_preset: Literal["marketing_site", "web_mobile_app", "ui_ux_redesign"] = "marketing_site"
    client_reply: Optional[str] = Field(None, description="Optional follow-up reply from client for Resolve Mode")


class VerifiedItem(BaseModel):
    id: str
    category: str
    fact: str
    quote: str
    char_start: int
    char_end: int
    line_number: int
    source_type: Literal["client_original", "client_reply", "user_manual"] = "client_original"


class UnclearItem(BaseModel):
    id: str
    category: str
    term: str
    risk: str
    quote: str
    char_start: int
    char_end: int
    line_number: int


class ContradictionTrap(BaseModel):
    id: str
    severity: Literal["critical", "warning"]
    trap_type: Literal["Constraint Clash", "Latent Dependency"]
    title: str
    detail: str
    trigger_quotes: List[str]


class MissingItem(BaseModel):
    id: str
    pillar: str
    category: str
    question: str
    mc_option_a: str
    mc_option_b: str
    priority: int  # 1 = Highest Blocker


class ShadowHallucinationToken(BaseModel):
    text: str
    is_hallucinated: bool
    reason: Optional[str] = None


class BriefField(BaseModel):
    key: str
    label: str
    value: str
    status: Literal["confirmed", "tbc", "user_edited"]
    quote: Optional[str] = None


class ChecklistItem(BaseModel):
    id: str
    task: str
    status: Literal["confirmed", "tbc"]
    quote: Optional[str] = None


class AnalyzeResponse(BaseModel):
    clarity_score: int
    risk_level: Literal["high", "moderate", "ready"]
    risk_label: str
    pillar_breakdown: dict
    confirmed: List[VerifiedItem]
    unclear: List[UnclearItem]
    contradictions: List[ContradictionTrap]
    missing: List[MissingItem]
    draft_brief: List[BriefField]
    checklist: List[ChecklistItem]
    shadow_comparison: List[ShadowHallucinationToken]
    resolved_count: int = 0
    engine_mode: str
