from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.schemas.resource import NearbyResource

router = APIRouter(prefix="/resources", tags=["resources"])


@router.get("", response_model=list[NearbyResource])
async def list_nearby_resources(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lng: float = Query(..., ge=-180.0, le=180.0),
    limit: int = Query(10, ge=1, le=50),
    session: AsyncSession = Depends(get_session),
) -> list[NearbyResource]:
    sql = text(
        """
        SELECT
            id,
            name,
            service_type,
            phone,
            notes,
            ST_Y(location::geometry) AS latitude,
            ST_X(location::geometry) AS longitude,
            ST_Distance(location, ST_GeogFromText(:origin)) AS distance_meters
        FROM resources
        ORDER BY ST_Distance(location, ST_GeogFromText(:origin)) ASC
        LIMIT :limit
        """
    )
    rows = (
        await session.execute(
            sql,
            {"origin": f"SRID=4326;POINT({lng} {lat})", "limit": limit},
        )
    ).mappings().all()
    return [NearbyResource.model_validate(dict(row)) for row in rows]
