from datetime import datetime

from pydantic import BaseModel, Field, field_validator


def _normalize_text(value: str) -> str:
    return " ".join(value.split())


class MedicalRecordCreate(BaseModel):
    patient_id: str = Field(..., min_length=24, max_length=24)
    appointment_id: str = Field(..., min_length=24, max_length=24)
    symptoms: str = Field(..., min_length=2, max_length=2000)
    diagnosis: str = Field(..., min_length=2, max_length=2000)
    treatment_plan: str = Field(..., min_length=2, max_length=2000)
    prescription: str = Field(default="", max_length=2000)
    notes: str = Field(default="", max_length=2000)

    @field_validator("symptoms", "diagnosis", "treatment_plan", "prescription", "notes")
    @classmethod
    def normalize_text(cls, value: str) -> str:
        return _normalize_text(value)


class MedicalRecordUpdate(BaseModel):
    symptoms: str | None = Field(default=None, min_length=2, max_length=2000)
    diagnosis: str | None = Field(default=None, min_length=2, max_length=2000)
    treatment_plan: str | None = Field(default=None, min_length=2, max_length=2000)
    prescription: str | None = Field(default=None, max_length=2000)
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("symptoms", "diagnosis", "treatment_plan", "prescription", "notes")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        return _normalize_text(value) if value is not None else value


class MedicalRecordResponse(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    appointment_id: str
    symptoms: str
    diagnosis: str
    treatment_plan: str
    prescription: str
    notes: str
    created_at: datetime
    updated_at: datetime
