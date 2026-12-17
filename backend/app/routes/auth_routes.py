from fastapi import APIRouter, Depends, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.schemas.auth_schema import AuthResponse, LoginRequest, LogoutResponse, RegisterRequest
from app.services.auth_service import AuthService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def get_auth_service(
    database: AsyncIOMotorDatabase = Depends(get_database),
) -> AuthService:
    return AuthService(database)


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register(
    payload: RegisterRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> AuthResponse:
    return await run_route_safely(lambda: auth_service.register_patient(payload))


@router.post("/login", response_model=AuthResponse)
async def login(
    payload: LoginRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> AuthResponse:
    return await run_route_safely(
        lambda: auth_service.authenticate_patient(
            username_or_email=payload.username_or_email,
            password=payload.password,
        )
    )


@router.post("/logout", response_model=LogoutResponse)
async def logout() -> LogoutResponse:
    return LogoutResponse(message="Logged out successfully.")
