"""Synthetic seed data for the SFL portfolio demo.

Generates 150 fictional incidents and 20 fictional resources across a Harare-area
bounding box so the hotspot map and resources page look alive on first run.

All data is synthetic. Every description is prefixed 'Synthetic seed.' so the
records are unmistakable in the database. Re-running this script truncates the
incidents, classifications, and resources tables first.

Run:
    apps\\api\\.venv\\Scripts\\python.exe seed\\seed.py
"""
from __future__ import annotations

import asyncio
import random
import secrets
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "apps" / "api"))

from geoalchemy2.elements import WKTElement  # noqa: E402
from sqlalchemy import text  # noqa: E402

from app.db import SessionLocal, engine  # noqa: E402
from app.models.enums import IncidentType, ServiceType  # noqa: E402
from app.models.incident import Incident  # noqa: E402
from app.models.resource import Resource  # noqa: E402

random.seed(42)

INCIDENT_COUNT = 150
RESOURCE_COUNT = 20

BBOX_MIN_LAT, BBOX_MAX_LAT = -17.90, -17.72
BBOX_MIN_LNG, BBOX_MAX_LNG = 30.95, 31.15

CLUSTERS: list[tuple[float, float, float]] = [
    (-17.825, 31.035, 0.005),
    (-17.835, 31.060, 0.010),
    (-17.795, 30.985, 0.012),
    (-17.870, 31.020, 0.008),
]

DESCRIPTIONS: dict[IncidentType, list[str]] = {
    IncidentType.harassment: [
        "Synthetic seed. Repeated unwanted comments from a stranger over several evenings while walking home.",
        "Synthetic seed. Catcalling and following on foot for two blocks before the person turned away.",
        "Synthetic seed. A co-passenger persisted with inappropriate remarks despite being asked to stop.",
        "Synthetic seed. Sustained verbal harassment outside a shop after declining unwanted attention.",
        "Synthetic seed. Public verbal abuse at a transport rank after a refusal to engage in conversation.",
    ],
    IncidentType.threat: [
        "Synthetic seed. Verbal threats made repeatedly, including a vague reference to a weapon nearby.",
        "Synthetic seed. Threatening voicemails left over several days following a disagreement.",
        "Synthetic seed. Direct threat to harm a relative, with implication the speaker knew the home address.",
        "Synthetic seed. Repeated written threats sent through a messaging app over the past two weeks.",
    ],
    IncidentType.stalking: [
        "Synthetic seed. Followed from work to home on multiple occasions in the past two weeks.",
        "Synthetic seed. An unknown individual has appeared at routine locations at the same times of day.",
        "Synthetic seed. Repeated appearance of an unfamiliar vehicle parked outside the residence.",
        "Synthetic seed. Persistent unwanted contact through multiple platforms after being blocked.",
    ],
    IncidentType.physical_assault: [
        "Synthetic seed. Pushed against a wall during an argument, resulting in visible bruising.",
        "Synthetic seed. Physically struck after declining to give money, leaving a minor head injury.",
        "Synthetic seed. Confrontation escalated to grabbing and shaking by a previously known individual.",
        "Synthetic seed. Slapped in public after refusing to leave with the other person.",
    ],
    IncidentType.sexual_assault: [
        "Synthetic seed. Unwanted physical contact in a crowded public transport setting.",
        "Synthetic seed. Forced kissing at a social gathering despite repeated refusals.",
        "Synthetic seed. Coerced touching by an acquaintance after declining to be alone with them.",
    ],
    IncidentType.domestic_violence: [
        "Synthetic seed. Recurring physical violence from a household member, escalating over the past month.",
        "Synthetic seed. Pattern of intimidation, control of finances, and occasional shoving by a partner.",
        "Synthetic seed. Pushed during an argument in the home, with a prior history of verbal abuse.",
        "Synthetic seed. Pattern of being prevented from leaving the home and contacting friends.",
    ],
    IncidentType.other: [
        "Synthetic seed. Incident did not fit other categories but involved a credible safety concern.",
        "Synthetic seed. Coercive control pattern involving isolation from friends and constant surveillance.",
    ],
}

INCIDENT_WEIGHTS: dict[IncidentType, int] = {
    IncidentType.harassment: 4,
    IncidentType.stalking: 3,
    IncidentType.threat: 2,
    IncidentType.physical_assault: 2,
    IncidentType.domestic_violence: 3,
    IncidentType.sexual_assault: 1,
    IncidentType.other: 1,
}

RESOURCE_SEEDS: list[tuple[str, ServiceType, str, str]] = [
    ("Central Synthetic Shelter", ServiceType.shelter, "+263 24 700 0001", "Synthetic seed: 24-hour shelter."),
    ("Riverside Demo Shelter", ServiceType.shelter, "+263 24 700 0002", "Synthetic seed: residential support."),
    ("Northern Demo Shelter", ServiceType.shelter, "+263 24 700 0003", "Synthetic seed: women and children."),
    ("Westview Demo Shelter", ServiceType.shelter, "+263 24 700 0004", "Synthetic seed: temporary accommodation."),
    ("Hilltop Demo Shelter", ServiceType.shelter, "+263 24 700 0005", "Synthetic seed: short-stay."),
    ("Avenues Demo Clinic", ServiceType.clinic, "+263 24 700 0010", "Synthetic seed: medical care, GBV-aware."),
    ("Eastside Synthetic Clinic", ServiceType.clinic, "+263 24 700 0011", "Synthetic seed: trauma-informed care."),
    ("Southside Demo Clinic", ServiceType.clinic, "+263 24 700 0012", "Synthetic seed: walk-in service."),
    ("Highveld Demo Clinic", ServiceType.clinic, "+263 24 700 0013", "Synthetic seed: 24h emergency."),
    ("Greendale Demo Clinic", ServiceType.clinic, "+263 24 700 0014", "Synthetic seed: family health."),
    ("Synthetic GBV Helpline A", ServiceType.helpline, "+263 8080 0741", "Synthetic seed: 24-hour helpline."),
    ("Synthetic GBV Helpline B", ServiceType.helpline, "+263 8080 0742", "Synthetic seed: helpline, daytime."),
    ("Synthetic Crisis Line", ServiceType.helpline, "+263 8080 0743", "Synthetic seed: crisis line."),
    ("Synthetic Counselling Line", ServiceType.helpline, "+263 8080 0744", "Synthetic seed: phone counselling."),
    ("Synthetic Survivor Hotline", ServiceType.helpline, "+263 8080 0745", "Synthetic seed: hotline."),
    ("Demo Legal Aid Office A", ServiceType.legal, "+263 24 770 5001", "Synthetic seed: legal advice."),
    ("Demo Legal Aid Office B", ServiceType.legal, "+263 24 770 5002", "Synthetic seed: court support."),
    ("Synthetic Pro Bono Network", ServiceType.legal, "+263 24 770 5003", "Synthetic seed: pro bono lawyers."),
    ("Synthetic Paralegal Service", ServiceType.legal, "+263 24 770 5004", "Synthetic seed: paralegal aid."),
    ("Synthetic Legal Walk-In", ServiceType.legal, "+263 24 770 5005", "Synthetic seed: walk-in legal advice."),
]


def _clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


def _random_reference() -> str:
    return secrets.token_urlsafe(8)


def _sample_location() -> tuple[float, float]:
    if random.random() < 0.6:
        lat0, lng0, sigma = random.choice(CLUSTERS)
        lat = random.gauss(lat0, sigma)
        lng = random.gauss(lng0, sigma)
    else:
        lat = random.uniform(BBOX_MIN_LAT, BBOX_MAX_LAT)
        lng = random.uniform(BBOX_MIN_LNG, BBOX_MAX_LNG)
    return _clamp(lat, BBOX_MIN_LAT, BBOX_MAX_LAT), _clamp(lng, BBOX_MIN_LNG, BBOX_MAX_LNG)


def _sample_incident_type() -> IncidentType:
    types, weights = zip(*INCIDENT_WEIGHTS.items())
    return random.choices(types, weights=weights, k=1)[0]


def _build_incident() -> Incident:
    itype = _sample_incident_type()
    template = random.choice(DESCRIPTIONS[itype])
    suffix = random.choice(
        [
            "",
            " Demo record.",
            " Generated for the technical demo.",
            " Fictional scenario.",
        ]
    )
    lat, lng = _sample_location()
    return Incident(
        incident_type=itype,
        description=(template + suffix).strip(),
        location=WKTElement(f"POINT({lng} {lat})", srid=4326),
        reporter_reference=_random_reference(),
    )


def _build_resource(seed_row: tuple[str, ServiceType, str, str]) -> Resource:
    name, service_type, phone, notes = seed_row
    lat = random.uniform(BBOX_MIN_LAT, BBOX_MAX_LAT)
    lng = random.uniform(BBOX_MIN_LNG, BBOX_MAX_LNG)
    return Resource(
        name=name,
        service_type=service_type,
        phone=phone,
        location=WKTElement(f"POINT({lng} {lat})", srid=4326),
        notes=notes,
    )


async def seed() -> tuple[int, int]:
    try:
        async with SessionLocal() as session:
            await session.execute(
                text("TRUNCATE TABLE classifications, incidents, resources CASCADE")
            )
            incidents = [_build_incident() for _ in range(INCIDENT_COUNT)]
            resources = [_build_resource(row) for row in RESOURCE_SEEDS[:RESOURCE_COUNT]]
            session.add_all(incidents)
            session.add_all(resources)
            await session.commit()
            return len(incidents), len(resources)
    finally:
        await engine.dispose()


def main() -> None:
    n_incidents, n_resources = asyncio.run(seed())
    print(
        f"Seeded {n_incidents} synthetic incidents and {n_resources} synthetic resources."
    )


if __name__ == "__main__":
    main()
