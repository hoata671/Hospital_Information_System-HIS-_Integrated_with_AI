import re
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class PatientProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    dob: date | None = None
    gender: str | None = Field(default=None, max_length=30)
    phone_number: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=255)

    @field_validator("full_name", "address")
    @classmethod
    def validate_required_text(cls, value: str | None) -> str | None:
        if value is None:
            return value
        normalized = value.strip()
        if not normalized:
            raise ValueError("Field must not be empty.")
        return normalized

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, value: str | None) -> str | None:
        if value is None:
            return value
        normalized = value.strip()
        if not re.fullmatch(r"(\+84|0)[0-9]{9,10}", normalized):
            raise ValueError("Phone number must be a valid Vietnamese phone number.")
        return normalized

    @field_validator("dob")
    @classmethod
    def validate_dob(cls, value: date | None) -> date | None:
        if value is not None and value >= date.today():
            raise ValueError("DOB must be in the past.")
        return value

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, value: str | None) -> str | None:
        if value is None:
            return value
        normalized = value.strip().lower()
        allowed_values = {"male", "female", "other"}
        if normalized not in allowed_values:
            raise ValueError("Gender must be one of: male, female, other.")
        return normalized


class PatientProfileResponse(BaseModel):
    id: str
    user_id: str
    patient_code: str
    email: EmailStr
    role: str = "patient"
    full_name: str
    dob: date | None = None
    gender: str = ""
    phone_number: str = ""
    address: str = ""
    description: str = ""
    medical_records: str = ""
    created_at: datetime
    updated_at: datetime
