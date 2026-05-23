import enum


class IncidentType(str, enum.Enum):
    physical_assault = "physical_assault"
    sexual_assault = "sexual_assault"
    harassment = "harassment"
    stalking = "stalking"
    domestic_violence = "domestic_violence"
    threat = "threat"
    other = "other"


class IncidentStatus(str, enum.Enum):
    submitted = "submitted"
    reviewed = "reviewed"
    archived = "archived"


class Severity(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class ServiceType(str, enum.Enum):
    shelter = "shelter"
    clinic = "clinic"
    helpline = "helpline"
    legal = "legal"
