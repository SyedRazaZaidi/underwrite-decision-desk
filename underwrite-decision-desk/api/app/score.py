from __future__ import annotations

from pathlib import Path

import joblib
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = [
    "annual_income",
    "dti",
    "credit_util",
    "late_12m",
    "inquiries_6m",
    "employment_months",
    "requested_amount",
    "existing_balance",
]

LABELS = {
    "annual_income": "Annual income",
    "dti": "Debt-to-income",
    "credit_util": "Credit utilisation",
    "late_12m": "Lates in 12 months",
    "inquiries_6m": "Inquiries (6 months)",
    "employment_months": "Time in job",
    "requested_amount": "Amount asked",
    "existing_balance": "Existing balance",
}


def _default_prob(row: dict) -> float:
    z = (
        -2.1
        + 3.4 * row["dti"]
        + 2.2 * row["credit_util"]
        + 0.55 * row["late_12m"]
        + 0.18 * row["inquiries_6m"]
        - 0.000012 * row["annual_income"]
        - 0.004 * row["employment_months"]
        + 0.000002 * row["requested_amount"]
        + 0.0000015 * row["existing_balance"]
    )
    return float(1 / (1 + np.exp(-z)))


def synthesize(n: int = 1600, seed: int = 7) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    rows = []
    y = []
    for _ in range(n):
        income = float(np.clip(rng.lognormal(10.7, 0.45), 18_000, 220_000))
        dti = float(np.clip(rng.beta(2.2, 4.5), 0.05, 0.72))
        util = float(np.clip(rng.beta(2.0, 3.2), 0.04, 0.98))
        late = int(rng.choice([0, 0, 0, 1, 2, 3], p=[0.52, 0.18, 0.12, 0.1, 0.05, 0.03]))
        inq = int(rng.integers(0, 8))
        emp = int(np.clip(rng.normal(42, 28), 2, 240))
        amount = float(np.clip(rng.lognormal(9.4, 0.55), 2_000, 80_000))
        bal = float(np.clip(rng.lognormal(8.8, 0.7), 0, 60_000))
        row = {
            "annual_income": income,
            "dti": dti,
            "credit_util": util,
            "late_12m": late,
            "inquiries_6m": inq,
            "employment_months": emp,
            "requested_amount": amount,
            "existing_balance": bal,
        }
        p = _default_prob(row)
        rows.append([row[k] for k in FEATURES])
        y.append(1 if rng.random() < p else 0)
    return np.asarray(rows, dtype=float), np.asarray(y, dtype=int)


def train(path: Path) -> Pipeline:
    x, y = synthesize()
    pipe = Pipeline(
        [
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=400, class_weight="balanced")),
        ]
    )
    pipe.fit(x, y)
    path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipe, path)
    return pipe


def load_model(path: Path) -> Pipeline:
    if not path.exists():
        return train(path)
    return joblib.load(path)


def vector(row: dict) -> list[float]:
    return [float(row[k]) for k in FEATURES]


def score_row(pipe: Pipeline, row: dict) -> dict:
    x = np.asarray([vector(row)], dtype=float)
    pd = float(pipe.predict_proba(x)[0, 1])
    score = int(np.clip(round(850 - pd * 420), 320, 830))
    scaler: StandardScaler = pipe.named_steps["scaler"]
    clf: LogisticRegression = pipe.named_steps["clf"]
    xs = scaler.transform(x)[0]
    contrib = clf.coef_[0] * xs
    reasons = []
    for name, c, raw in sorted(zip(FEATURES, contrib, x[0]), key=lambda t: abs(t[1]), reverse=True):
        side = "raises risk" if c > 0 else "supports approval"
        reasons.append(
            {
                "feature": name,
                "label": LABELS[name],
                "contribution": round(float(c), 4),
                "value": round(float(raw), 2),
                "side": side,
            }
        )
    if pd >= 0.38:
        rec = "decline"
    elif pd >= 0.18:
        rec = "review"
    else:
        rec = "approve"
    return {"pd": round(pd, 4), "score": score, "recommendation": rec, "reasons": reasons}


def policy_cutoffs() -> dict:
    return {"approve_below": 0.18, "decline_above": 0.38}
