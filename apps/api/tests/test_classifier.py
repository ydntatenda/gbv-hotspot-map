from unittest.mock import AsyncMock, MagicMock

import pytest

from app.models.enums import IncidentType, Severity
from app.services.classifier import (
    CLASSIFIER_MODEL,
    ClassificationOutput,
    classify_incident,
)


def _mock_client(stop_reason: str, parsed_output: ClassificationOutput | None) -> AsyncMock:
    client = AsyncMock()
    response = MagicMock()
    response.stop_reason = stop_reason
    response.parsed_output = parsed_output
    client.messages.parse.return_value = response
    return client


@pytest.mark.asyncio
async def test_classify_threat_with_weapon_returns_high_severity():
    expected = ClassificationOutput(
        severity=Severity.high,
        category="verbal_threat_pattern",
        rationale="Repeated direct threats accompanied by display of a weapon indicate elevated risk of imminent harm.",
    )
    client = _mock_client("end_turn", expected)

    result = await classify_incident(
        incident_type=IncidentType.threat,
        description="They keep telling me they will hurt me, and yesterday they showed me a knife.",
        client=client,
    )

    assert result == expected

    client.messages.parse.assert_awaited_once()
    call_kwargs = client.messages.parse.await_args.kwargs
    assert call_kwargs["model"] == CLASSIFIER_MODEL
    assert call_kwargs["output_format"] is ClassificationOutput
    assert call_kwargs["thinking"] == {"type": "adaptive"}
    assert call_kwargs["messages"][0]["role"] == "user"
    assert "threat" in call_kwargs["messages"][0]["content"].lower()


@pytest.mark.asyncio
async def test_classify_isolated_harassment_returns_low_severity():
    expected = ClassificationOutput(
        severity=Severity.low,
        category="verbal_harassment",
        rationale="Single isolated incident of unwanted verbal attention from a stranger with no continued contact.",
    )
    client = _mock_client("end_turn", expected)

    result = await classify_incident(
        incident_type=IncidentType.harassment,
        description="A stranger catcalled me once as I walked past their car. They drove away straight after.",
        client=client,
    )

    assert result.severity == Severity.low
    assert result.category == "verbal_harassment"
    assert result == expected


@pytest.mark.asyncio
async def test_classify_returns_safe_default_on_refusal():
    client = _mock_client("refusal", None)

    result = await classify_incident(
        incident_type=IncidentType.other,
        description="<graphic content omitted>",
        client=client,
    )

    assert result.severity == Severity.medium
    assert result.category == "unclassified"
    assert "manual review" in result.rationale.lower()


@pytest.mark.asyncio
async def test_classify_returns_safe_default_when_parsed_output_missing():
    client = _mock_client("end_turn", None)

    result = await classify_incident(
        incident_type=IncidentType.stalking,
        description="Someone has been following me to and from work for two weeks.",
        client=client,
    )

    assert result.severity == Severity.medium
    assert result.category == "unclassified"
    assert "unavailable" in result.rationale.lower()
