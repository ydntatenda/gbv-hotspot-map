# SFL

A technical demonstration of a gender-based-violence (GBV) incident reporting and hotspot mapping system. A reporter submits an incident through an anonymous form; the API validates the input, stores the report along with a geographic coordinate, calls a Claude model for an advisory classification, and serves an aggregated hotspot view to the web app. A separate page lists nearby support services sorted by distance. This is a portfolio project to show system-design choices, not a live service, and every incident or resource shown is synthetic data produced by the seed script in this repository.

## Architecture

```mermaid
flowchart LR
    user([Browser])
    web[Next.js web app]
    api[FastAPI]
    db[(PostgreSQL + PostGIS)]
    claude[Anthropic Claude API]

    user --> web
    web -->|REST + JSON| api
    api -->|SQLAlchemy async| db
    api -->|structured output| claude
```

The web app talks only to the API. The API owns persistence in PostGIS and the advisory classification call to Claude. The classification result is stored next to the incident; the resources endpoint never reads it.

## Screenshot

<!--
    Replace this placeholder with a screenshot or short GIF of the hotspot map.
    Suggested path: docs/screenshots/hotspot-map.png
    The image below will render once that file exists.
-->

![Hotspot map (placeholder, drop a screenshot at docs/screenshots/hotspot-map.png)](docs/screenshots/hotspot-map.png)

## Stack

- Frontend: Next.js 14 (App Router), TypeScript, TailwindCSS, MapLibre GL JS, TanStack Query, React Hook Form, Zod.
- Backend: FastAPI on Python 3.11, async SQLAlchemy 2.0, Alembic, Pydantic v2, Uvicorn.
- Database: PostgreSQL 16 with the PostGIS extension. Locations stored as geography points with SRID 4326.
- LLM: Anthropic Claude API, model `claude-opus-4-7`, structured output validated by a Pydantic schema.
- Dev runtime: Docker Compose for the database. The API and web app run on the host from their respective environments.

## Run locally

You will need Docker Desktop, Python 3.11, and Node 18 or newer. The commands below use the Windows venv path (`.venv/Scripts/python.exe`); on macOS or Linux substitute `.venv/bin/python` and use `cp` in place of `copy`.

Bring up the database. From the repository root:

```
docker compose -f infra/docker-compose.yml up -d
```

Set up environment variables. From the repository root:

```
copy .env.example .env
```

`ANTHROPIC_API_KEY` is optional. Without it, reports still submit; the advisory classifier simply records nothing for each one.

Install and migrate the API. From `apps/api`:

```
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt
.venv/Scripts/python.exe -m alembic upgrade head
```

Seed the synthetic data. From the repository root:

```
apps/api/.venv/Scripts/python.exe seed/seed.py
```

Run the API. From `apps/api`:

```
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Install and run the web app. In a second terminal, from `apps/web`:

```
copy .env.local.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000/map` to see the hotspots from the seeded data. The report form is at `/report`; the resources page is at `/resources`.

## Design notes

Reports are anonymous by design, not by accident. There is no sign-in step, no email or phone field, no IP address logged into the incidents table, and no device fingerprint. The optional reporter reference returned after a successful submission is a random URL-safe token generated server-side; it is not derived from anything that identifies the person submitting and exists only so that a reporter who wants a way to refer back to a specific record has one. Location is captured as a coordinate in a PostGIS geography column with SRID 4326. No street address, no reverse geocode, and no place name is stored. The map endpoint snaps incidents to a roughly one-kilometre grid via `ST_SnapToGrid` before serving the GeoJSON, so even the public hotspot view does not expose individual submission points.

The Claude classification is treated as advisory throughout the system. When a report is submitted, the API calls the model with a structured-output schema constrained to a fixed severity enum, a short category label, and a one-sentence rationale, and stores the result alongside the incident. That record is for review and later analysis. The resources endpoint does not consult it. Anyone who calls `GET /resources?lat=&lng=` receives the full list, sorted by distance from the supplied coordinate, regardless of whether their own report was classified as low or critical, and regardless of whether the classifier ran at all. Routing access to support services through a language model would make the system worse, not better: it would tie a survivor's ability to find help to the quality of a model's reading of free-form text. The classifier offers a second opinion to a human reviewer and stays out of the access path.
