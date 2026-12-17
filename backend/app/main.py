from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from openai import APIConnectionError, APIError, APITimeoutError
from pymongo.errors import PyMongoError

from app.core.config import settings
from app.core.database import close_mongo_connection, connect_to_mongo, get_database
from app.models.appointment_model import ensure_appointment_indexes
from app.models.department_model import ensure_department_indexes
from app.models.doctor_model import ensure_doctor_indexes
from app.models.knowledge_model import ensure_knowledge_indexes
from app.models.medical_record_model import ensure_medical_record_indexes
from app.models.patient_model import ensure_patient_indexes
from app.models.user_model import ensure_user_indexes
from app.routes.appointment_routes import router as appointment_router
from app.routes.admin_appointment_routes import router as admin_appointment_router
from app.routes.admin_department_routes import router as admin_department_router
from app.routes.admin_knowledge_routes import router as admin_knowledge_router
from app.routes.admin_patient_routes import router as admin_patient_router
from app.routes.admin_permission_routes import router as admin_permission_router
from app.routes.admin_user_routes import router as admin_user_router
from app.routes.auth_routes import router as auth_router
from app.routes.chatbot_routes import router as chatbot_router
from app.routes.doctor_routes import router as doctor_router
from app.routes.medical_record_routes import router as medical_record_router
from app.routes.options_routes import router as options_router
from app.routes.patient_routes import router as patient_router
from app.utils.response import (
    database_exception_handler,
    generic_exception_handler,
    http_exception_handler,
    openai_exception_handler,
    validation_exception_handler,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongo()
    await ensure_user_indexes(get_database())
    await ensure_patient_indexes(get_database())
    await ensure_appointment_indexes(get_database())
    await ensure_knowledge_indexes(get_database())
    await ensure_doctor_indexes(get_database())
    await ensure_medical_record_indexes(get_database())
    await ensure_department_indexes(get_database())
    yield
    await close_mongo_connection()


app = FastAPI(
    title="HIS Integrated AI Chatbot System - Patient API",
    version="0.1.0",
    description="Backend API for the patient module of the HIS AI chatbot system.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(PyMongoError, database_exception_handler)
app.add_exception_handler(APITimeoutError, openai_exception_handler)
app.add_exception_handler(APIConnectionError, openai_exception_handler)
app.add_exception_handler(APIError, openai_exception_handler)
app.add_exception_handler(Exception, generic_exception_handler)

app.include_router(auth_router)
app.include_router(patient_router)
app.include_router(appointment_router)
app.include_router(chatbot_router)
app.include_router(doctor_router)
app.include_router(medical_record_router)
app.include_router(admin_user_router)
app.include_router(admin_patient_router)
app.include_router(admin_department_router)
app.include_router(admin_appointment_router)
app.include_router(admin_permission_router)
app.include_router(admin_knowledge_router)
app.include_router(options_router)


@app.get("/api/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    return {"status": "ok"}
