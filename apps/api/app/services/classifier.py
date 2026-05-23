from __future__ import annotations

from functools import lru_cache

from anthropic import AsyncAnthropic
from pydantic import BaseModel, Field

from app.config import settings
from app.models.enums import IncidentType, Severity

CLASSIFIER_MODEL = "claude-opus-4-7"
MAX_CATEGORY_CHARS = 64
MAX_RATIONALE_CHARS = 280

SYSTEM_PROMPT = """You are an advisory classifier for a Gender-Based Violence (GBV) incident reporting system. You receive an incident type and a description from an anonymous reporter, and you return a structured classification.

Constraints:
- Your classification is advisory only. It is never used to gate access to support resources; every reporter receives the same resources regardless of your output.
- Err toward higher severity when the description references weapons, physical injury, threats to life, repeated harm, or explicit fear of imminent danger.
- Use a short, neutral, snake_case category label (e.g. physical_violence, verbal_threat_pattern, stalking_behaviour, coercive_control).
- Keep the rationale to one or two sentences in neutral, clinical language. Do not address the reporter. Do not name any person, location, or organisation.
- Do not include advice, moralising, or directives."""


class ClassificationOutput(BaseModel):
    severity: Severity
    category: str = Field(..., max_length=MAX_CATEGORY_CHARS)
    rationale: str = Field(..., max_length=MAX_RATIONALE_CHARS)


@lru_cache(maxsize=1)
def _get_default_client() -> AsyncAnthropic:
    if not settings.anthropic_api_key:
        raise RuntimeError(
            "ANTHROPIC_API_KEY is not configured; set it in the repo-root .env file."
        )
    return AsyncAnthropic(api_key=settings.anthropic_api_key)


def _safe_default(rationale: str) -> ClassificationOutput:
    return ClassificationOutput(
        severity=Severity.medium,
        category="unclassified",
        rationale=rationale,
    )


async def classify_incident(
    *,
    incident_type: IncidentType,
    description: str,
    client: AsyncAnthropic | None = None,
) -> ClassificationOutput:
    active_client = client or _get_default_client()
    user_content = (
        f"Incident type: {incident_type.value}\n\nDescription:\n{description.strip()}"
    )

    response = await active_client.messages.parse(
        model=CLASSIFIER_MODEL,
        max_tokens=1024,
        thinking={"type": "adaptive"},
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_content}],
        output_format=ClassificationOutput,
    )

    if getattr(response, "stop_reason", None) == "refusal":
        return _safe_default(
            "Automatic classification was declined; flag for manual review."
        )

    parsed = getattr(response, "parsed_output", None)
    if not isinstance(parsed, ClassificationOutput):
        return _safe_default("Automatic classification unavailable for this report.")
    return parsed
