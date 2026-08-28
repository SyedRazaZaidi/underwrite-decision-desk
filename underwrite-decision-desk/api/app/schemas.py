from datetime import datetime

from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: str

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    token: str
    user: UserOut


class ReasonOut(BaseModel):
    feature: str
    label: str
    contribution: float
    value: float
    side: str


class ApplicantOut(BaseModel):
    id: str
    name: str
    city: str
    region: str
    age_band: str
    product: str
    annual_income: float
    dti: float
    credit_util: float
    late_12m: int
    inquiries_6m: int
    employment_months: int
    requested_amount: float
    existing_balance: float
    story: str
    pd: float
    score: int
    recommendation: str
    status: str
    decision_note: str
    decided_by: str
    decided_at: datetime | None
    created_at: datetime
    reasons: list[ReasonOut] = []

    model_config = {"from_attributes": True}


class DecideIn(BaseModel):
    action: str
    note: str = ""


class SliceRow(BaseModel):
    key: str
    n: int
    pending: int
    approved: int
    declined: int
    mean_pd: float
    approval_rate: float


class OverviewOut(BaseModel):
    pending: int
    approved: int
    declined: int
    escalated: int
    mean_pd_pending: float
    cutoff_approve: float
    cutoff_decline: float


class AuditOut(BaseModel):
    id: str
    actor: str
    action: str
    entity_type: str
    entity_id: str
    detail: str
    created_at: datetime

    model_config = {"from_attributes": True}
