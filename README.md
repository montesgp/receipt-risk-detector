# Transfer Receipt Risk Engine

[![CI](https://github.com/montesgp/receipt-risk-detector/actions/workflows/ci.yml/badge.svg)](https://github.com/montesgp/receipt-risk-detector/actions/workflows/ci.yml)

> Working title. Replace it when the product receives its final name.

Open-source engine for analyzing images of Argentine transfer receipts and returning an explainable fraud-risk assessment.

**Live demo:** <https://montesgp.github.io/receipt-risk-detector/> (public demo environment; no
availability or data guarantees, see [ADR 0004](docs/adr/0004-single-public-demo-environment.md)).

The system does **not** certify that a transfer exists and does **not** issue an absolute `REAL` or `FAKE` verdict. It inspects the submitted artifact, extracts financial data, collects technical evidence and returns a reproducible risk score that helps a beneficiary perform manual reconciliation.

## Product principle

```text
No evidence of fraud != proof of authenticity
```

Only reconciliation against the beneficiary's bank account can confirm that the transfer was credited.

## MVP 1

MVP 1 accepts a `JPEG`, `PNG` or `WebP` image and performs:

- File safety and format validation.
- SHA-256 calculation without retaining the image.
- EXIF and creator-software metadata inspection.
- C2PA / Content Credentials inspection when present.
- Local OCR without paid model tokens.
- Extraction of amount, date, parties, CBU/CVU, CUIT/CUIL and operation identifier.
- Deterministic Argentine financial-data validation.
- Explainable fraud-risk scoring.
- JSON response suitable for the web client, workflow-automation tools, WhatsApp and Telegram bots.

MVP 1 excludes authentication, organizations, persistent history, bank connections, automatic reconciliation and trained fraud-classification models. See [PRD](docs/PRD.md) and [Roadmap](docs/ROADMAP.md).

## Stack

| Area | Technology |
| --- | --- |
| Web | SvelteKit 5, TypeScript, Tailwind CSS v4 (@tailwindcss/vite) over DESIGN.md tokens |
| API | Python 3.12+, FastAPI, Pydantic |
| Image processing | Pillow, OpenCV |
| OCR | PaddleOCR first; Tesseract as benchmark/fallback candidate |
| Provenance | ExifTool and C2PA-compatible tooling |
| Vision | PyTorch / MobileNetV3-Small, local weights, no external calls |
| Testing | pytest, Vitest, Playwright |
| Packaging | `uv`, Docker, Docker Compose |
| Persistence | None in MVP 1 |

## Architecture

```mermaid
flowchart LR
    A["SvelteKit web client"] -->|"multipart/form-data"| B["FastAPI"]
    H["External automation clients"] -->|"multipart/form-data"| B
    B --> C["File validation"]
    C --> D["Parallel analyzers"]
    D --> E["Metadata and C2PA"]
    D --> F["OCR"]
    D --> G["Financial rules"]
    D --> K["Visual inspection (PyTorch)"]
    E --> I["Risk engine"]
    F --> I
    G --> I
    K --> I
    I --> J["FraudAssessment JSON"]
```

The frontend is never the source of truth for scoring. FastAPI owns validation, orchestration and the public contract. Analyzer implementations are replaceable adapters. The risk engine is deterministic and versioned.

Read the detailed [architecture](docs/ARCHITECTURE.md).

## API example

```bash
curl -X POST http://localhost:8000/v1/receipts/analyze \
  -H "Accept: application/json" \
  -F "file=@samples/receipt.png"
```

Example response:

```json
{
  "analysis_id": "sha256:4f...",
  "engine_version": "0.3.0",
  "ruleset_version": "2026-09-06",
  "classification": "SUSPICIOUS",
  "risk_score": 74,
  "confidence_score": 86,
  "recommended_action": "MANUAL_RECONCILIATION",
  "signals": [],
  "extracted_data": {},
  "limitations": [
    "This assessment does not confirm that the transfer exists or was credited."
  ]
}
```

Interactive documentation will be available at `/docs`, `/redoc` and `/openapi.json`. The MVP API has no access token, but deployments must enforce file-size limits, timeouts and rate limiting. See [API contract](docs/API.md).

## Local development

The API needs the `exiftool` binary on `PATH` (see `apps/api/src/receipt_risk/adapters/metadata/exiftool.py`);
on Windows that means either installing it separately or — the recommended path —
running the API containerized, where it's already baked into the image
(`apps/api/Dockerfile`). The web client runs natively with Vite; it only
needs `PUBLIC_API_BASE_URL` to reach the API, containerized or not, so there's
no need to containerize it too.

```bash
# Terminal 1 — API, containerized (exiftool and all system deps already installed)
docker compose up --build

# Terminal 2 — Web client, native
cd apps/web
npm install
npm run dev
```

Expected services:

```text
Web:  http://localhost:5173
API:  http://localhost:8000
Docs: http://localhost:8000/docs
```

Alternatively, run the API natively too (only if `exiftool` is installed and on `PATH`):

```bash
cd apps/api
RECEIPT_RISK_CORS_ALLOWED_ORIGINS=http://localhost:5173 uv run uvicorn receipt_risk.bootstrap.app:app --reload
```

Without `RECEIPT_RISK_CORS_ALLOWED_ORIGINS` set to the web dev server's origin, every request from
the browser fails as a network error indistinguishable from the API being down. See
[Local-Setup](docs/wiki/Local-Setup.md) for the full walkthrough, including `apps/web/env.sample`.

## Repository layout

```text
.
├── apps/
│   ├── api/
│   └── web/
├── docs/
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── DESIGN.md
│   ├── PRD.md
│   └── ROADMAP.md
├── samples/
├── AGENTS.md
├── CONTRIBUTING.md
├── LICENSE
├── SECURITY.md
└── README.md
```

## Documentation for contributors and agents

Start in this order:

1. [PRD](docs/PRD.md): product scope and acceptance criteria.
2. [Architecture](docs/ARCHITECTURE.md): boundaries and dependency rules.
3. [API](docs/API.md): public integration contract.
4. [Design](docs/DESIGN.md): UX and visual language.
5. [Roadmap](docs/ROADMAP.md): later stages that must not leak into MVP 1.
6. [AGENTS.md](AGENTS.md): implementation workflow and required derived documentation.

## Privacy and security

- Do not persist submitted receipts in MVP 1.
- Use private temporary files only when an analyzer requires a filesystem path.
- Delete temporary artifacts in a `finally` path.
- Never log raw images, OCR text containing personal data or full financial identifiers.
- Mask sensitive fields in UI and operational logs.
- Treat every upload as hostile input.

See [SECURITY.md](SECURITY.md).

## Open source

Licensed under the [Apache License 2.0](LICENSE). Contributions are welcome through [issues](https://github.com/montesgp/receipt-risk-detector/issues) and pull requests after reading [CONTRIBUTING.md](CONTRIBUTING.md). Process and onboarding documentation lives in the [Wiki](https://github.com/montesgp/receipt-risk-detector/wiki).

## Disclaimer

This software produces a technical risk assessment of a submitted receipt image. It is not a banking service, legal opinion, fraud conviction or guarantee of payment. A low score is not proof that a transfer is authentic. Confirm payment through the beneficiary's bank account before delivering goods or services.
