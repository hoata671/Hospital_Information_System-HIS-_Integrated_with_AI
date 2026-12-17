from datetime import date, datetime

from pydantic import BaseModel, EmailStr, Field, field_validator


class PaginationMeta(BaseModel):
    total: int
    page: int
    page_size: int


class PaginatedResponse(BaseModel):
    items: list
    meta: PaginationMeta


class AdminUserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    role: str = Field(..., pattern="^(patient|doctor|admin)$")
    status: str = Field(default="active", pattern="^(active|inactive)$")
    description: str | None = Field(default=None, max_length=500)


class AdminUserUpdate(BaseModel):
    username: str | None = Field(default=None, min_length=3, max_length=50)
    email: EmailStr | None = None
    password: str | None = Field(default=None, min_length=8, max_length=128)
    role: str | None = Field(default=None, pattern="^(patient|doctor|admin)$")
    status: str | None = Field(default=None, pattern="^(active|inactive)$")
    description: str | None = Field(default=None, max_length=500)


class AdminUserRoleUpdate(BaseModel):
    role: str = Field(..., pattern="^(patient|doctor|admin)$")


class AdminUserStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(active|inactive)$")


class AdminUserListQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=10, ge=1, le=100)
    search: str | None = None
    role: str | None = Field(default=None, pattern="^(patient|doctor|admin)$")
    status: str | None = Field(default=None, pattern="^(active|inactive)$")
    include_deleted: bool = False


class AdminPatientCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=100)
    phone_number: str = Field(..., min_length=9, max_length=20)
    dob: date | None = None
    gender: str | None = Field(default=None, pattern="^(male|female|other)$")
    address: str | None = Field(default=None, max_length=255)
    status: str = Field(default="active", pattern="^(active|inactive)$")


class AdminPatientUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    phone_number: str | None = Field(default=None, min_length=9, max_length=20)
    dob: date | None = None
    gender: str | None = Field(default=None, pattern="^(male|female|other)$")
    address: str | None = Field(default=None, max_length=255)
    status: str | None = Field(default=None, pattern="^(active|inactive)$")
    description: str | None = Field(default=None, max_length=500)


class AdminPatientListQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=10, ge=1, le=100)
    search: str | None = None
    status: str | None = Field(default=None, pattern="^(active|inactive)$")
    include_deleted: bool = False


class DepartmentCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: str = Field(..., min_length=2, max_length=500)
    location: str = Field(..., min_length=2, max_length=255)
    status: str = Field(default="active", pattern="^(active|inactive)$")


class DepartmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, min_length=2, max_length=500)
    location: str | None = Field(default=None, min_length=2, max_length=255)
    status: str | None = Field(default=None, pattern="^(active|inactive)$")


class DepartmentListQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=10, ge=1, le=100)
    search: str | None = None
    status: str | None = Field(default=None, pattern="^(active|inactive)$")


class AdminAppointmentCreate(BaseModel):
    patient_id: str | None = Field(default=None, min_length=24, max_length=24)
    patient_name: str | None = Field(default=None, min_length=2, max_length=100)
    patient_phone: str | None = Field(default=None, min_length=9, max_length=20)
    doctor_id: str = Field(..., min_length=24, max_length=24)
    department_id: str = Field(..., min_length=24, max_length=24)
    doctor_name: str = Field(..., min_length=2, max_length=100)
    department_name: str = Field(..., min_length=2, max_length=100)
    appointment_date: date
    time_slot: str = Field(..., min_length=3, max_length=30)
    symptom_description: str | None = Field(default=None, max_length=1000)
    status: str = Field(
        default="scheduled",
        pattern="^(scheduled|confirmed|in_progress|completed|cancelled|rescheduled)$",
    )


class AdminAppointmentUpdate(BaseModel):
    doctor_id: str | None = Field(default=None, min_length=24, max_length=24)
    department_id: str | None = Field(default=None, min_length=24, max_length=24)
    doctor_name: str | None = Field(default=None, min_length=2, max_length=100)
    department_name: str | None = Field(default=None, min_length=2, max_length=100)
    appointment_date: date | None = None
    time_slot: str | None = Field(default=None, min_length=3, max_length=30)
    symptom_description: str | None = Field(default=None, max_length=1000)
    status: str | None = Field(
        default=None,
        pattern="^(scheduled|confirmed|in_progress|completed|cancelled|rescheduled)$",
    )


class AdminAppointmentListQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=10, ge=1, le=100)
    search: str | None = None
    status: str | None = Field(
        default=None,
        pattern="^(scheduled|confirmed|in_progress|completed|cancelled|rescheduled)$",
    )
    patient_id: str | None = Field(default=None, min_length=24, max_length=24)
    doctor_id: str | None = Field(default=None, min_length=24, max_length=24)
    department_id: str | None = Field(default=None, min_length=24, max_length=24)
    appointment_date: date | None = None


class AdminKnowledgeCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    content: str = Field(..., min_length=2, max_length=5000)
    source: str = Field(default="manual", min_length=2, max_length=100)
    tags: list[str] = Field(default_factory=list)

    @field_validator("tags")
    @classmethod
    def normalize_tags(cls, value: list[str]) -> list[str]:
        return [tag.strip().lower() for tag in value if tag.strip()]


class AdminKnowledgeUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=255)
    content: str | None = Field(default=None, min_length=2, max_length=5000)
    source: str | None = Field(default=None, min_length=2, max_length=100)
    tags: list[str] | None = None

    @field_validator("tags")
    @classmethod
    def normalize_optional_tags(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return value
        return [tag.strip().lower() for tag in value if tag.strip()]


class AdminKnowledgeListQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=10, ge=1, le=100)
    search: str | None = None
    source: str | None = None
    tag: str | None = None


class AdminListQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=10, ge=1, le=100)
    search: str | None = None
