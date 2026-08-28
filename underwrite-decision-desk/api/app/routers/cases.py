from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Applicant, Decision, User
from ..schemas import ApplicantOut, DecideIn, ReasonOut
from ..score import load_model, score_row
from ..seed import MODEL_PATH, nid, write_audit
from ..security import get_current_user

router = APIRouter(prefix="/cases", tags=["cases"])


def _pack(row: Applicant) -> ApplicantOut:
    pipe = load_model(MODEL_PATH)
    scored = score_row(
        pipe,
        {
            "annual_income": row.annual_income,
            "dti": row.dti,
            "credit_util": row.credit_util,
            "late_12m": row.late_12m,
            "inquiries_6m": row.inquiries_6m,
            "employment_months": row.employment_months,
            "requested_amount": row.requested_amount,
            "existing_balance": row.existing_balance,
        },
    )
    data = ApplicantOut.model_validate(row)
    return data.model_copy(
        update={
            "reasons": [ReasonOut.model_validate(r) for r in scored["reasons"]],
            "pd": scored["pd"],
            "score": scored["score"],
            "recommendation": scored["recommendation"],
        }
    )


@router.get("", response_model=list[ApplicantOut])
def list_cases(
    status: str | None = None,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ApplicantOut]:
    q = db.query(Applicant).order_by(Applicant.created_at.desc())
    if status:
        q = q.filter(Applicant.status == status)
    return [_pack(r) for r in q.limit(80).all()]


@router.get("/{case_id}", response_model=ApplicantOut)
def get_case(case_id: str, _: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ApplicantOut:
    row = db.query(Applicant).filter(Applicant.id == case_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="File not found")
    return _pack(row)


@router.post("/{case_id}/decide", response_model=ApplicantOut)
def decide(
    case_id: str,
    body: DecideIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicantOut:
    if body.action not in {"approved", "declined", "escalated"}:
        raise HTTPException(status_code=400, detail="action must be approved, declined, or escalated")
    row = db.query(Applicant).filter(Applicant.id == case_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="File not found")
    row.status = body.action
    row.decision_note = body.note
    row.decided_by = user.name
    row.decided_at = datetime.utcnow()
    db.add(
        Decision(
            id=nid("dec"),
            applicant_id=row.id,
            actor=user.name,
            action=body.action,
            note=body.note,
            pd_at_decision=row.pd,
        )
    )
    write_audit(db, user.name, f"case.{body.action}", "applicant", row.id, body.note or body.action)
    db.commit()
    db.refresh(row)
    return _pack(row)
