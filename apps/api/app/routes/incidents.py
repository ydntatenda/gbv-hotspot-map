from __future__ import annotations

import logging
import secrets

from fastapi import APIRouter, Depends, Query, status
from geoalchemy2.elements import WKTElement
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.models.classification import Classification
from app.models.incident import Incident
from app.schemas.hotspot import HotspotCollection, HotspotFeature, HotspotProperties
from app.schemas.incident import IncidentCreate, IncidentCreated
from app.services.classifier import classify_incident

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/incidents", tags=["incidents"])

REPORTER_REFERENCE_BYTES = 8


def _generate_reporter_reference() -> str:
    return secrets.token_urlsafe(REPORTER_REFERENCE_BYTES)


@router.post("", response_model=IncidentCreated, status_code=status.HTTP_201_CREATED)
async def create_incident(
    payload: IncidentCreate,
    session: AsyncSession = Depends(get_session),
) -> IncidentCreated:
    point = WKTElement(
        f"POINT({payload.longitude} {payload.latitude})", srid=4326
    )
    incident = Incident(
        incident_type=payload.incident_type,
        description=payload.description,
        location=point,
        reporter_reference=_generate_reporter_reference(),
    )
    session.add(incident)
    await session.flush()

    try:
        result = await classify_incident(
            incident_type=payload.incident_type,
            description=payload.description,
        )
    except Exception:
        logger.exception(
            "Classification failed for incident %s; storing report without classification",
            incident.id,
        )
    else:
        session.add(
            Classification(
                incident_id=incident.id,
                severity=result.severity,
                category=result.category,
                model_rationale=result.rationale,
            )
        )

    await session.commit()
    await session.refresh(incident)

    return IncidentCreated(
        reporter_reference=incident.reporter_reference,
        status=incident.status,
        created_at=incident.created_at,
    )


@router.get("/hotspots", response_model=HotspotCollection)
async def get_hotspots(
    precision: float = Query(0.01, gt=0.0, le=1.0),
    session: AsyncSession = Depends(get_session),
) -> HotspotCollection:
    sql = text(
        """
        SELECT
            ST_X(ST_Centroid(ST_Collect(location::geometry))) AS lng,
            ST_Y(ST_Centroid(ST_Collect(location::geometry))) AS lat,
            COUNT(*) AS count
        FROM incidents
        GROUP BY ST_SnapToGrid(location::geometry, :precision)
        """
    )
    rows = (
        await session.execute(sql, {"precision": precision})
    ).mappings().all()

    features = [
        HotspotFeature(
            geometry={"type": "Point", "coordinates": [row["lng"], row["lat"]]},
            properties=HotspotProperties(count=row["count"]),
        )
        for row in rows
    ]
    return HotspotCollection(features=features)
