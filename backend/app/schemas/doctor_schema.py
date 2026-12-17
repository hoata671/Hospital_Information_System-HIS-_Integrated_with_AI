from datetime import date, datetime

from pydantic import BaseModel, Field


class DoctorProfileResponse(BaseModel):
    id: str
    user_id: str
    full_name: str
    specialization: str
    certificate_id: str
    department_id: str
    phone_number: str = ""
    address: str = ""
    avatar_url: str = ""


class DoctorAppointmentResponse(BaseModel):
    id: str
    patient_id: str
    patient_name: str
    patient_phone: str = ""
    doctor_id: str
    department_id: str
    appointment_date: date
    time_slot: str
    symptom_description: str = ""
    status: str
    created_at: datetime
    updated_at: datetime


class DoctorDashboardSummaryResponse(BaseModel):
    waiting: int
    completed: int
    pending_results: int
    update_requests: int


class DoctorPatientHistoryItemResponse(BaseModel):
    appointment_id: str
    patient_id: str
    patient_name: str
    patient_phone: str = ""
    appointment_date: date
    time_slot: str
    symptom_description: str = ""
    diagnosis: str = ""
    status: str
    record_id: str = ""
    created_at: datetime


class PatientInfoResponse(BaseModel):
    id: str
    user_id: str
    full_name: str
    dob: date | None = None
    gender: str = ""
    phone_number: str = ""
    address: str = ""
    description: str = ""
    created_at: datetime
    updated_at: datetime


class PatientHistoryResponse(BaseModel):
    patient: PatientInfoResponse
    appointments: list[DoctorAppointmentResponse]
    medical_records: list["MedicalRecordResponse"]


from app.schemas.medical_record_schema import MedicalRecordResponse

PatientHistoryResponse.model_rebuild()


class DoctorProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    specialization: str | None = Field(default=None, min_length=2, max_length=120)
    department_id: str | None = Field(default=None, min_length=24, max_length=24)
    phone_number: str | None = Field(default=None, min_length=9, max_length=20)
    address: str | None = Field(default=None, max_length=255)
    avatar_url: str | None = Field(default=None, max_length=500)
    password: str | None = Field(default=None, min_length=8, max_length=128)
