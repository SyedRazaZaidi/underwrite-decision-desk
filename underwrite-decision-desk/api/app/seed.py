from __future__ import annotations

import secrets
from datetime import datetime, timedelta
from pathlib import Path

from sqlalchemy.orm import Session

from .models import Applicant, AuditEvent, Decision, User
from .score import load_model, score_row
from .security import hash_password

DEMO_PASSWORD = "underwrite-demo"
MODEL_PATH = Path(__file__).resolve().parent.parent / "model" / "underwrite.joblib"

NAMES = [
    ("Ayesha Malik", "Lahore", "Punjab", "25-34"),
    ("Omar Qureshi", "Karachi", "Sindh", "35-44"),
    ("Hina Farooq", "Islamabad", "Federal", "25-34"),
    ("Bilal Sheikh", "Faisalabad", "Punjab", "45-54"),
    ("Sara Nadeem", "Peshawar", "Khyber", "18-24"),
    ("Danish Raza", "Multan", "Punjab", "35-44"),
    ("Nimra Ali", "Hyderabad", "Sindh", "25-34"),
    ("Hamza Tariq", "Rawalpindi", "Punjab", "35-44"),
    ("Fatima Noor", "Quetta", "Balochistan", "25-34"),
    ("Usman Ghani", "Sialkot", "Punjab", "45-54"),
    ("Zara Kamal", "Karachi", "Sindh", "35-44"),
    ("Ali Haider", "Lahore", "Punjab", "18-24"),
    ("Mehwish Khan", "Gujranwala", "Punjab", "25-34"),
    ("Tariq Mehmood", "Sukkur", "Sindh", "45-54"),
    ("Iqra Saeed", "Abbottabad", "Khyber", "25-34"),
    ("Shahid Anwar", "Bahawalpur", "Punjab", "35-44"),
    ("Rabia Shah", "Karachi", "Sindh", "25-34"),
    ("Junaid Akram", "Lahore", "Punjab", "35-44"),
    ("Sana Iftikhar", "Islamabad", "Federal", "35-44"),
    ("Waleed Asif", "Faisalabad", "Punjab", "25-34"),
    ("Hira Yousaf", "Karachi", "Sindh", "45-54"),
    ("Adnan Butt", "Sahiwal", "Punjab", "35-44"),
    ("Maha Javed", "Peshawar", "Khyber", "25-34"),
    ("Fahad Iqbal", "Lahore", "Punjab", "18-24"),
]


def nid(prefix: str) -> str:
    return f"{prefix}_{secrets.token_hex(6)}"


def write_audit(db: Session, actor: str, action: str, entity_type: str, entity_id: str, detail: str = "") -> None:
    db.add(
        AuditEvent(
            id=nid("aud"),
            actor=actor,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            detail=detail,
        )
    )


def seed_if_empty(db: Session) -> None:
    pipe = load_model(MODEL_PATH)
    if db.query(User).first():
        return

    db.add_all(
        [
            User(
                id="usr_raza",
                email="underwriter@underwrite.dev",
                name="Syed Raza",
                role="underwriter",
                password_hash=hash_password(DEMO_PASSWORD),
            ),
            User(
                id="usr_lead",
                email="lead@underwrite.dev",
                name="Nida Rahman",
                role="lead",
                password_hash=hash_password(DEMO_PASSWORD),
            ),
        ]
    )

    rng_vals = [
        (42000, 0.22, 0.31, 0, 1, 36, 8000, 2100, "personal"),
        (28000, 0.48, 0.81, 2, 4, 11, 15000, 9400, "personal"),
        (91000, 0.18, 0.24, 0, 0, 84, 22000, 4000, "auto"),
        (54000, 0.33, 0.55, 1, 2, 28, 12000, 7200, "personal"),
        (19000, 0.61, 0.92, 3, 6, 8, 9000, 11000, "personal"),
        (73000, 0.27, 0.41, 0, 1, 52, 18000, 3500, "auto"),
        (61000, 0.39, 0.67, 1, 3, 19, 25000, 8800, "personal"),
        (110000, 0.14, 0.19, 0, 0, 110, 30000, 1200, "home-improve"),
        (33000, 0.44, 0.73, 2, 5, 14, 7000, 5600, "personal"),
        (48000, 0.29, 0.38, 0, 2, 40, 10000, 2900, "personal"),
        (26000, 0.52, 0.88, 4, 7, 6, 14000, 13000, "personal"),
        (82000, 0.21, 0.28, 0, 1, 67, 16000, 2400, "auto"),
        (39000, 0.41, 0.62, 1, 3, 22, 11000, 6100, "personal"),
        (57000, 0.36, 0.49, 0, 2, 31, 9000, 4300, "personal"),
        (24000, 0.58, 0.79, 2, 5, 9, 6000, 8000, "personal"),
        (99000, 0.16, 0.22, 0, 0, 96, 28000, 1800, "home-improve"),
        (45000, 0.31, 0.47, 1, 1, 25, 8500, 3700, "personal"),
        (31000, 0.46, 0.71, 1, 4, 16, 13000, 7700, "personal"),
        (68000, 0.24, 0.33, 0, 1, 48, 14000, 2600, "auto"),
        (21000, 0.64, 0.95, 3, 6, 5, 8000, 12000, "personal"),
        (76000, 0.26, 0.36, 0, 2, 58, 19000, 4100, "personal"),
        (50000, 0.34, 0.58, 1, 2, 29, 12000, 5400, "personal"),
        (35000, 0.43, 0.69, 2, 3, 13, 10000, 6900, "personal"),
        (88000, 0.19, 0.27, 0, 0, 72, 21000, 2200, "home-improve"),
    ]

    stories = {
        "approve": "Clean file. Income covers the ask. Model is comfortable — still needs your stamp.",
        "review": "Borderline. Reasons pull both ways. This is the actual job.",
        "decline": "High utilisation or thin/late history. Model would decline. You may still escalate.",
    }

    now = datetime.utcnow()
    pending_n = 0
    for i, ((name, city, region, age), vals) in enumerate(zip(NAMES, rng_vals)):
        income, dti, util, late, inq, emp, amount, bal, product = vals
        feat = {
            "annual_income": income,
            "dti": dti,
            "credit_util": util,
            "late_12m": late,
            "inquiries_6m": inq,
            "employment_months": emp,
            "requested_amount": amount,
            "existing_balance": bal,
        }
        scored = score_row(pipe, feat)
        rec = scored["recommendation"]
        if pending_n < 10:
            status = "pending"
            pending_n += 1
            decided_by, decided_at, note = "", None, ""
        elif rec == "approve":
            status = "approved"
            decided_by, decided_at, note = "Syed Raza", now - timedelta(days=2), "Income and tenure support the ask."
        elif rec == "decline":
            status = "declined"
            decided_by, decided_at, note = "Nida Rahman", now - timedelta(days=3), "Utilisation and lates outside policy."
        else:
            status = "escalated"
            decided_by, decided_at, note = "Syed Raza", now - timedelta(days=1), "Sent to lead — thin file."

        db.add(
            Applicant(
                id=f"app_{i:02d}",
                name=name,
                city=city,
                region=region,
                age_band=age,
                product=product,
                story=stories[rec],
                status=status,
                decision_note=note,
                decided_by=decided_by,
                decided_at=decided_at,
                created_at=now - timedelta(hours=i * 5),
                **feat,
                pd=scored["pd"],
                score=scored["score"],
                recommendation=rec,
            )
        )
        if status != "pending":
            db.add(
                Decision(
                    id=nid("dec"),
                    applicant_id=f"app_{i:02d}",
                    actor=decided_by,
                    action=status,
                    note=note,
                    pd_at_decision=scored["pd"],
                    created_at=decided_at or now,
                )
            )

    write_audit(db, "system", "seed", "book", "uw_book", "Loaded 24 files. Region is monitored, not a model feature.")
    db.commit()
