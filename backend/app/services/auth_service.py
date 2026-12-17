from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError

from app.core.security import create_access_token, get_password_hash, verify_password
from app.models.user_model import USER_COLLECTION, build_user_document
from app.schemas.auth_schema import RegisterRequest, UserResponse


def serialize_user(user: dict[str, Any]) -> UserResponse:
    return UserResponse(
        id=str(user["_id"]),
        username=user["username"],
        email=user["email"],
        role=user["role"],
        status=user.get("status", "active"),
        is_deleted=user.get("isDeleted", False),
        last_login=user.get("lastLogin"),
        description=user.get("description", ""),
        created_at=user["createdAt"],
    )


class AuthService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.users = database[USER_COLLECTION]

    async def register_patient(self, payload: RegisterRequest) -> dict[str, Any]:
        username = payload.username.strip()
        email = payload.email.lower()

        existing_user = await self.users.find_one(
            {"$or": [{"email": email}, {"username": username}]}
        )
        if existing_user:
            if existing_user["email"] == email:
                detail = "Email is already registered."
            else:
                detail = "Username is already taken."
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=detail)

        user_document = build_user_document(
            username=username,
            email=email,
            password_hash=get_password_hash(payload.password),
            description=payload.description,
        )

        try:
            result = await self.users.insert_one(user_document)
        except DuplicateKeyError as exc:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email or username is already registered.",
            ) from exc

        user_document["_id"] = result.inserted_id
        access_token = create_access_token(
            subject=str(result.inserted_id),
            additional_claims={"role": user_document["role"]},
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": serialize_user(user_document),
        }

    async def authenticate_patient(
        self,
        *,
        username_or_email: str,
        password: str,
    ) -> dict[str, Any]:
        login_identifier = username_or_email.strip()
        normalized_email = login_identifier.lower()

        user = await self.users.find_one(
            {
                "$or": [
                    {"email": normalized_email},
                    {"username": login_identifier},
                ]
            }
        )

        if not user or not verify_password(password, user["passwordHash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username/email or password.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if user.get("isDeleted"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is deactivated.",
            )

        if user.get("status", "active") != "active":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is inactive.",
            )

        await self.users.update_one(
            {"_id": user["_id"]},
            {"$set": {"lastLogin": datetime.now(timezone.utc)}},
        )
        user["lastLogin"] = datetime.now(timezone.utc)

        access_token = create_access_token(
            subject=str(user["_id"]),
            additional_claims={"role": user["role"]},
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": serialize_user(user),
        }
