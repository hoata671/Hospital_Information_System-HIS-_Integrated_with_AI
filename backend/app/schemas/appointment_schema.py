from datetime import date, datetime

from pydantic import BaseModel, Field, field_validator

from app.models.appointment_model import AppointmentStatus


class AppointmentCreate(BaseModel):
    doctor_id: str = Field(..., min_length=24, max_length=24)
    department_id: str = Field(..., min_length=24, max_length=24)
    doctor_name: str = Field(..., min_length=2, max_length=100)
    department_name: str = Field(..., min_length=2, max_length=100)
    appointment_date: date
    time_slot: str = Field(..., min_length=3, max_length=30)
    symptom_description: str | None = Field(default=None, max_length=1000)

    @field_validator("appointment_date")
    @classmethod
    def validate_appointment_date(cls, value: date) -> date:
        if value < date.today():
            raise ValueError("Appointment date cannot be in the past.")
        return value


class AppointmentUpdate(BaseModel):
    doctor_id: str | None = Field(default=None, min_length=24, max_length=24)
    department_id: str | None = Field(default=None, min_length=24, max_length=24)
    doctor_name: str | None = Field(default=None, min_length=2, max_length=100)
    department_name: str | None = Field(default=None, min_length=2, max_length=100)
    appointment_date: date | None = None
    time_slot: str | None = Field(default=None, min_length=3, max_length=30)
    symptom_description: str | None = Field(default=None, max_length=1000)


class AppointmentRescheduleRequest(BaseModel):
    appointment_date: date
    time_slot: str = Field(..., min_length=3, max_length=30)
    symptom_description: str | None = Field(default=None, max_length=1000)

    @field_validator("appointment_date")
    @classmethod
    def validate_appointment_date(cls, value: date) -> date:
        if value < date.today():
            raise ValueError("Appointment date cannot be in the past.")
        return value


class AppointmentResponse(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    department_id: str
    doctor_name: str
    department_name: str
    appointment_date: date
    time_slot: str
    symptom_description: str = ""
    status: AppointmentStatus
    created_at: datetime
    updated_at: datetime


class AppointmentCancelResponse(BaseModel):
    message: str
    appointment: AppointmentResponse
