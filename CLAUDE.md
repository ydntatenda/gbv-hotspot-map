# CLAUDE.md

## What this is

A full-stack technical demonstration of a gender-based-violence (GBV) incident-reporting and hotspot-mapping system. A reporter submits an incident through an anonymous form; the backend classifies risk and type with an LLM using structured output, stores the case with a geospatial point, and a map aggregates incidents into hotspots. A resource directory surfaces nearby support services.

This is a portfolio project, not a deployed service. All incident data is synthetic seed data. The app must never be framed, in code comments, UI copy, or README, as a live tool that real survivors use. It is a demonstration of system design: typed backend, geospatial database, LLM classification, interactive map.

Owner: Tatenda Ncube-Muchandibaya. Solo build. Goal: a clean, demoable GitHub repo that runs locally with one command.

## Stack (do not deviate without asking)

- Frontend: Next.js 14 (App Router) + TypeScript, TailwindCSS, MapLibre GL JS (no Mapbox token), TanStack Query, React Hook Form + Zod
- Backend: FastAPI (Python 3.12), SQLAlchemy 2.0 async, Alembic for migrations, Pydantic v2, Uvicorn
- Database: PostgreSQL 16 with the PostGIS extension
- LLM: Anthropic Claude API via the SDK, structured output for classification. No fine-tuning.
- Dev/runtime: docker-compose brings up Postgres+PostGIS, the API, and the web app together
- Repo layout: monorepo. apps/web (Next.js), apps/api (FastAPI), infra/ (docker-compose, init SQL), seed/ (synthetic data generator)

## Build order (domain model BEFORE any UI)

Build and verify each step before moving on. Do not scaffold the whole thing at once.

1. infra: docker-compose with a postgis/postgis image, a healthcheck, and an init script enabling the PostGIS extension. Verify Postgres comes up and `SELECT postgis_version();` works.
2. apps/api: FastAPI skeleton, async SQLAlchemy engine, Alembic configured. One health endpoint. Verify it connects to the db.
3. Domain model + migrations, in this order:
   - `incidents`: id (uuid), created_at, incident_type (enum), description (text), location (geography POINT 4326), reporter_reference (short random string for optional lookup, NOT tied to identity), status
   - `classifications`: id, incident_id (fk), severity (enum), category, model_rationale (text), created_at
   - `resources`: id, name, service_type (enum: shelter/clinic/helpline/legal), phone, location (geography POINT 4326), notes
   Generate Alembic migrations. Verify tables and PostGIS columns exist.
4. Classification service: a function that takes incident type + description and calls Claude with a structured-output schema returning {severity, category, rationale}. Conservative prompt. The classifier is advisory only; it must never gate access to resources. Unit-test it with a couple of synthetic descriptions and a mocked API response.
5. API endpoints: POST /incidents (validates with Pydantic, stores point, runs classification, returns reference string), GET /incidents/hotspots (returns aggregated geojson for the map), GET /resources?lat=&lng= (proximity-sorted via PostGIS ST_Distance). Type everything.
6. seed/: a script generating ~150 synthetic incidents across a plausible bounding box and ~20 synthetic resources, so the map looks alive on first run. Clearly labelled synthetic.
7. apps/web: report form (no auth, Zod validation), a MapLibre map rendering hotspots from the API, a resources page. Use TanStack Query for fetching. Keep the UI clean and restrained; no pink, no emoji illustrations.
8. README (see required contents below).

## Hard rules (security and harm — these are not optional)

- No authentication gate on the report-submission flow. "Anonymous" is a design constraint, not a missing feature.
- Never store anything that links a report to a person: no IP logging on the incident table, no device fingerprint, no email. The reporter_reference is random and identity-free.
- The LLM classification is advisory. It must NOT decide whether someone sees resources. Everyone sees resources regardless of classification.
- All seed data is synthetic. No real case data, ever, anywhere in the repo or git history.
- Secrets (ANTHROPIC_API_KEY) live in .env, which is gitignored. Provide a .env.example with placeholder values. Never paste a key into code or a committed file.
- Run a security pass before considering it done: check for hardcoded secrets, missing input validation, SQL injection surface (use parameterised queries / the ORM, never string-built SQL), and over-permissive CORS.
- README must state plainly: portfolio/technical-demo project, synthetic data, not a live service.

## Tatenda's writing rules (apply to all README and doc prose)

No em dashes; use commas, semicolons, colons, or full stops. British punctuation: single quotes primary, '-ise' not '-ize'. Prose over bullets where prose reads better; headers only for navigation. No AI-tells ('delve', 'tapestry', 'navigate the landscape of'). Code requests: write the code, no padding.

## README required contents

1. One-paragraph description, stating it is a technical demo with synthetic data, not a live service
2. Architecture diagram (a simple mermaid diagram is fine): web -> api -> postgis, and api -> Claude
3. Screenshot or GIF of the hotspot map working
4. Stack list
5. "Run locally" section: `docker-compose up`, the one command, plus how to seed
6. A short "Design notes" section explaining the anonymous-by-design choice and that classification is advisory. This is the part that signals judgment to a technical reviewer, and it is the strongest thing on the repo.
