from pydantic import BaseModel, Field, field_validator, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime
from bson import ObjectId


def validate_objectid(v: Any) -> str:
    """Validate and convert ObjectId to string for Pydantic v2 compatibility."""
    if isinstance(v, ObjectId):
        return str(v)
    if isinstance(v, str):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return v
    raise ValueError("Invalid objectid type")


class Patient(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
        json_encoders={ObjectId: str, datetime: lambda v: v.isoformat()},
    )

    id: Optional[str] = Field(default=None, alias="_id")
    token: int
    name: str
    triage: Literal["Standard", "Urgent", "Emergency"]
    status: Literal["waiting", "serving", "served", "hold", "no_show"]
    triage_priority: int = 3
    issued_at: datetime
    called_at: Optional[datetime] = None
    served_at: Optional[datetime] = None

    @field_validator("id", mode="before")
    @classmethod
    def validate_id(cls, v):
        if v is None:
            return None
        return validate_objectid(v)


class QueueState(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
        json_encoders={ObjectId: str, datetime: lambda v: v.isoformat()},
    )

    active: List[Patient]
    on_hold: List[Patient]
    currently_serving: Optional[Patient] = None
    next_token_number: int = 1
    avg_consultation_minutes: int = 15
    total_served_today: int = 0
    theme: Literal["calm", "moderate", "long_wait"] = "calm"
    total_wait_minutes: int = 0
    hourly_counts: dict = Field(default_factory=dict)
    avg_actual_time: Optional[float] = None


class DailyStats(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
        json_encoders={ObjectId: str},
    )

    id: Optional[str] = Field(default=None, alias="_id")
    date: str
    total_served: int = 0
    peak_hour: Optional[int] = None
    avg_actual_time: Optional[float] = None
    avg_estimated_time: Optional[float] = None
    hourly_counts: dict = Field(default_factory=dict)

    @field_validator("id", mode="before")
    @classmethod
    def validate_id(cls, v):
        if v is None:
            return None
        return validate_objectid(v)
