from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Applicant, User
from ..schemas import OverviewOut, SliceRow
from ..score import policy_cutoffs
from ..security import get_current_user

router = APIRouter(tags=["book"])


@router.get("/overview", response_model=OverviewOut)
def overview(_: User = Depends(get_current_user), db: Session = Depends(get_db)) -> OverviewOut:
    rows = db.query(Applicant).all()
    pending = [r for r in rows if r.status == "pending"]
    cuts = policy_cutoffs()
    return OverviewOut(
        pending=len(pending),
        approved=len([r for r in rows if r.status == "approved"]),
        declined=len([r for r in rows if r.status == "declined"]),
        escalated=len([r for r in rows if r.status == "escalated"]),
        mean_pd_pending=round(sum(r.pd for r in pending) / len(pending), 4) if pending else 0,
        cutoff_approve=cuts["approve_below"],
        cutoff_decline=cuts["decline_above"],
    )


def _slice(rows: list[Applicant], key: str) -> SliceRow:
    n = len(rows)
    approved = len([r for r in rows if r.status == "approved"])
    decided = [r for r in rows if r.status in {"approved", "declined"}]
    return SliceRow(
        key=key,
        n=n,
        pending=len([r for r in rows if r.status == "pending"]),
        approved=approved,
        declined=len([r for r in rows if r.status == "declined"]),
        mean_pd=round(sum(r.pd for r in rows) / n, 4) if n else 0,
        approval_rate=round(approved / len(decided), 3) if decided else 0,
    )


@router.get("/slices", response_model=dict[str, list[SliceRow]])
def slices(_: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict[str, list[SliceRow]]:
    rows = db.query(Applicant).all()
    by_region: dict[str, list[Applicant]] = {}
    by_age: dict[str, list[Applicant]] = {}
    for r in rows:
        by_region.setdefault(r.region, []).append(r)
        by_age.setdefault(r.age_band, []).append(r)
    return {
        "region": [_slice(v, k) for k, v in sorted(by_region.items())],
        "age_band": [_slice(v, k) for k, v in sorted(by_age.items())],
        "note": [],
    }
