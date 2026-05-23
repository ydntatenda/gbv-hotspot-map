from __future__ import annotations

import uuid

from pydantic import BaseModel, Field

from app.models.enums import ServiceType


class NearbyResource(BaseModel):
    id: uuid.UUID
    name: str
    service_type: ServiceType
    phone: str | None = None
    notes: str | None = None
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    distance_meters: float = Field(..., ge=0.0)
