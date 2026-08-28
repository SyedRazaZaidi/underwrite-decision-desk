# Underwrite

Credit **decision desk**. The model scores a file. A human stamps Approve, Decline, or Escalate.

Built as a BSAI portfolio product: tabular risk, reason codes, policy cutoffs, and **fairness slices on attributes the model does not see**.

## Why this is the product

A notebook AUC is not underwriting. Clouds of probability without a stamp are a demo. Underwrite is the committee table: a person, a score, *why*, and your name on the decision.

Region and age band are **monitored, not trained on**.

## Demo (90 seconds)

1. Sign in `underwriter@underwrite.dev` / `underwrite-demo` — you are **Syed Raza**
2. Open **Inbox** — manila files, not a KPI wall
3. Open a borderline file — red bars raise risk, green supports approval
4. Stamp **Approve** / **Decline** / **Escalate**
5. Open **Fairness** — approval rate by region even though region is not a feature

## Stack

| Layer | Choice |
| --- | --- |
| Desk | Next.js 15, Fraunces + Source Sans, Tailwind |
| API | FastAPI, SQLAlchemy, SQLite |
| Model | scikit-learn `StandardScaler` + `LogisticRegression` (trained on synthetic data at seed) |
| Reasons | coefficient × scaled value |

No GPU. No API key. No bank data.

## Run locally

Python 3.10+ and Node 18+. Two terminals.

```bash
cd api
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

```bash
cd web
npm install
copy .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| User | Password | Role |
| --- | --- | --- |
| underwriter@underwrite.dev | underwrite-demo | stamp files |
| lead@underwrite.dev | underwrite-demo | same |

## Tests

```bash
cd api
pytest -q
```

## License

Personal portfolio. Demo credentials are public on purpose.

<img width="1363" height="690" alt="image" src="https://github.com/user-attachments/assets/f3884405-aab4-4aac-aeab-9a1078e68878" />

<img width="1350" height="687" alt="image" src="https://github.com/user-attachments/assets/4bbbd5d2-993c-43de-bb9e-985f2ed789f4" />

<img width="1353" height="687" alt="image" src="https://github.com/user-attachments/assets/4b959887-b0bc-43ed-9230-60f07f510021" />

<img width="1350" height="687" alt="image" src="https://github.com/user-attachments/assets/e9cfadcc-8868-4c03-8869-99c16763ff88" />

<img width="1352" height="684" alt="image" src="https://github.com/user-attachments/assets/9bf57898-3965-4e28-b5e5-00a046e9df89" />

<img width="1353" height="688" alt="image" src="https://github.com/user-attachments/assets/d6bf8ab7-b99b-44f7-b388-29c39523c5ea" />





