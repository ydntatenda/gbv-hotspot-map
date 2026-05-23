from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class HotspotProperties(BaseModel):
    count: int = Field(..., ge=1)


class HotspotFeature(BaseModel):
    type: Literal["Feature"] = "Feature"
    geometry: dict[str, Any]
    properties: HotspotProperties


class HotspotCollection(BaseModel):
    type: Literal["FeatureCollection"] = "FeatureCollection"
    features: list[HotspotFeature]
