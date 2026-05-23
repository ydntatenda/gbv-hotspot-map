from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import IncidentStatus, IncidentType


class IncidentCreate(BaseModel):
    incident_type: IncidentType
    description: str = Field(..., min_length=20, max_length=4000)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)


class IncidentCreated(BaseModel):
    reporter_reference: str
    status: IncidentStatus
    created_at: datetime
