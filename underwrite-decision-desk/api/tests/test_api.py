from app.main import app
from fastapi.testclient import TestClient

from app.score import load_model, score_row
from app.security import hash_password, verify_password
from pathlib import Path


def test_password() -> None:
    h = hash_password("underwrite-demo")
    assert verify_password("underwrite-demo", h)


def test_risky_scores_higher() -> None:
    pipe = load_model(Path("model/underwrite.joblib"))
    safe = score_row(
        pipe,
        {
            "annual_income": 110000,
            "dti": 0.12,
            "credit_util": 0.15,
            "late_12m": 0,
            "inquiries_6m": 0,
            "employment_months": 96,
            "requested_amount": 8000,
            "existing_balance": 500,
        },
    )
    risky = score_row(
        pipe,
        {
            "annual_income": 22000,
            "dti": 0.62,
            "credit_util": 0.94,
            "late_12m": 3,
            "inquiries_6m": 6,
            "employment_months": 4,
            "requested_amount": 18000,
            "existing_balance": 14000,
        },
    )
    assert risky["pd"] > safe["pd"]
    assert risky["recommendation"] in {"decline", "review"}


def test_login_book():
    with TestClient(app) as client:
        assert client.get("/health").json()["ok"] == "underwrite"
        bad = client.post("/auth/login", json={"email": "underwriter@underwrite.dev", "password": "nope"})
        assert bad.status_code == 401
        ok = client.post("/auth/login", json={"email": "underwriter@underwrite.dev", "password": "underwrite-demo"})
        token = ok.json()["token"]
        assert ok.json()["user"]["name"] == "Syed Raza"
        h = {"Authorization": f"Bearer {token}"}
        ov = client.get("/overview", headers=h)
        assert ov.status_code == 200
        assert ov.json()["pending"] >= 1
        cases = client.get("/cases?status=pending", headers=h)
        assert len(cases.json()) >= 1
        first = cases.json()[0]
        assert first["reasons"]
        sl = client.get("/slices", headers=h)
        assert "region" in sl.json()
