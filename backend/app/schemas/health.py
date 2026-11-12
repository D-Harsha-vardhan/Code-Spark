from datetime import datetime

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Health-check payload returned by the backend service."""

    status: str
    service: str
    version: str
    environment: str
    database: str
    timestamp: datetime

