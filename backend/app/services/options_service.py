from __future__ import annotations

import re
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.appointment_model import AppointmentStatus
from app.models.department_model import DEPARTMENT_COLLECTION
from app.models.doctor_model import DOCTOR_COLLECTION
from app.models.knowledge_model import KNOWLEDGE_COLLECTION
from app.models.user_model import USER_COLLECTION


DEFAULT_TIME_SLOTS = [
    "08:00",
    "08:30",
    "09:00",
    "09:30",
    "10:00",
    "10:30",
    "13:00",
    "13:30",
    "14:00",
    "14:30",
    "15:00",
    "15:30",
]


class OptionsService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.departments = database[DEPARTMENT_COLLECTION]
        self.doctors = database[DOCTOR_COLLECTION]
        self.users = database[USER_COLLECTION]
        self.knowledge = database[KNOWLEDGE_COLLECTION]

    async def get_departments(
        self,
        *,
        query: str | None = None,
        limit: int = 30,
        include_inactive: bool = False,
    ) -> list[dict[str, Any]]:
        criteria: dict[str, Any] = {}
        if not include_inactive:
            # Backward compatible: legacy records may not have status, treat as active.
            criteria["$or"] = [
                {"status": "active"},
                {"status": {"$exists": False}},
                {"status": None},
                {"status": ""},
            ]
        if query:
            name_filter = {"name": {"$regex": re.escape(query.strip()), "$options": "i"}}
            if "$or" in criteria:
                criteria = {"$and": [{"$or": criteria["$or"]}, name_filter]}
            else:
                criteria.update(name_filter)
        cursor = self.departments.find(criteria).sort("name", 1).limit(limit)
        return [self._department_option(item) async for item in cursor]

    async def get_doctors(
        self,
        *,
        department_id: str | None = None,
        query: str | None = None,
        limit: int = 30,
    ) -> list[dict[str, Any]]:
        match_doctor: dict[str, Any] = {}
        if department_id:
            if not ObjectId.is_valid(department_id):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="department_id must be a valid ObjectId.",
                )
            oid = ObjectId(department_id)
            # Backward compatible: some legacy records may store departmentId as string.
            match_doctor["$or"] = [{"departmentId": oid}, {"departmentId": str(oid)}]

        pipeline: list[dict[str, Any]] = [{"$match": match_doctor}]
        pipeline.extend(
            [
                {
                    "$lookup": {
                        "from": USER_COLLECTION,
                        "localField": "userId",
                        "foreignField": "_id",
                        "as": "user",
                    }
                },
                {"$unwind": "$user"},
                {
                    "$match": {
                        "$or": [
                            {"user.status": "active"},
                            {"user.status": {"$exists": False}},
                            {"user.status": None},
                            {"user.status": ""},
                        ],
                        "user.isDeleted": {"$ne": True},
                        "user.role": "doctor",
                    }
                },
            ]
        )

        if query:
            escaped = re.escape(query.strip())
            pipeline.append(
                {
                    "$match": {
                        "$or": [
                            {"fullName": {"$regex": escaped, "$options": "i"}},
                            {"specialization": {"$regex": escaped, "$options": "i"}},
                        ]
                    }
                }
            )

        pipeline.extend([{"$sort": {"fullName": 1}}, {"$limit": limit}])
        rows = await self.doctors.aggregate(pipeline).to_list(length=limit)
        return [self._doctor_option(row) for row in rows]

    async def get_doctor_specializations(
        self,
        *,
        query: str | None = None,
        limit: int = 20,
    ) -> list[dict[str, str]]:
        pipeline: list[dict[str, Any]] = [
            {"$match": {"specialization": {"$type": "string", "$ne": ""}}},
            {
                "$project": {
                    "normalized": {"$trim": {"input": "$specialization"}},
                }
            },
            {"$match": {"normalized": {"$ne": ""}}},
        ]
        if query:
            pipeline.append(
                {
                    "$match": {
                        "normalized": {"$regex": re.escape(query.strip()), "$options": "i"}
                    }
                }
            )
        pipeline.extend(
            [
                {"$group": {"_id": "$normalized"}},
                {"$sort": {"_id": 1}},
                {"$limit": limit},
            ]
        )
        rows = await self.doctors.aggregate(pipeline).to_list(length=limit)
        return [
            {"value": row["_id"], "label": row["_id"]}
            for row in rows
            if row.get("_id")
        ]

    async def get_knowledge_sources(
        self,
        *,
        query: str | None = None,
        limit: int = 20,
    ) -> list[dict[str, str]]:
        pipeline: list[dict[str, Any]] = [
            {"$match": {"isDeleted": {"$ne": True}, "source": {"$type": "string", "$ne": ""}}},
            {"$project": {"normalized": {"$toLower": "$source"}}},
        ]
        if query:
            pipeline.append(
                {
                    "$match": {
                        "normalized": {"$regex": re.escape(query.strip().lower()), "$options": "i"}
                    }
                }
            )
        pipeline.extend(
            [
                {"$group": {"_id": "$normalized"}},
                {"$sort": {"_id": 1}},
                {"$limit": limit},
            ]
        )
        rows = await self.knowledge.aggregate(pipeline).to_list(length=limit)
        sources = {row["_id"] for row in rows if row.get("_id")}
        sources.update({"manual", "medical_record"})
        return [{"value": source, "label": source} for source in sorted(sources)[:limit]]

    async def get_knowledge_tags(
        self,
        *,
        query: str | None = None,
        limit: int = 20,
    ) -> list[dict[str, str]]:
        pipeline: list[dict[str, Any]] = [
            {"$match": {"isDeleted": {"$ne": True}}},
            {"$unwind": "$tags"},
            {"$project": {"normalized": {"$toLower": "$tags"}}},
            {"$match": {"normalized": {"$ne": ""}}},
        ]
        if query:
            pipeline.append(
                {
                    "$match": {
                        "normalized": {"$regex": re.escape(query.strip().lower()), "$options": "i"}
                    }
                }
            )
        pipeline.extend(
            [
                {"$group": {"_id": "$normalized"}},
                {"$sort": {"_id": 1}},
                {"$limit": limit},
            ]
        )
        rows = await self.knowledge.aggregate(pipeline).to_list(length=limit)
        return [
            {"value": row["_id"], "label": row["_id"]}
            for row in rows
            if row.get("_id")
        ]

    @staticmethod
    def get_roles() -> list[dict[str, str]]:
        return [
            {"value": "patient", "label": "patient"},
            {"value": "doctor", "label": "doctor"},
            {"value": "admin", "label": "admin"},
        ]

    @staticmethod
    def get_user_statuses() -> list[dict[str, str]]:
        return [
            {"value": "active", "label": "active"},
            {"value": "inactive", "label": "inactive"},
        ]

    @staticmethod
    def get_department_statuses() -> list[dict[str, str]]:
        return [
            {"value": "active", "label": "active"},
            {"value": "inactive", "label": "inactive"},
        ]

    @staticmethod
    def get_appointment_statuses() -> list[dict[str, str]]:
        return [{"value": status.value, "label": status.value} for status in AppointmentStatus]

    @staticmethod
    def get_time_slots() -> list[dict[str, str]]:
        return [{"value": slot, "label": slot} for slot in DEFAULT_TIME_SLOTS]

    @staticmethod
    def get_genders() -> list[dict[str, str]]:
        return [
            {"value": "male", "label": "male"},
            {"value": "female", "label": "female"},
            {"value": "other", "label": "other"},
        ]

    @staticmethod
    def get_schedule_periods() -> list[dict[str, str]]:
        return [
            {"value": "", "label": "all"},
            {"value": "morning", "label": "morning"},
            {"value": "afternoon", "label": "afternoon"},
        ]

    @staticmethod
    def _department_option(item: dict[str, Any]) -> dict[str, Any]:
        item_id = str(item["_id"])
        name = item.get("name", "")
        return {
            "value": item_id,
            "label": name,
            "id": item_id,
            "name": name,
            "description": item.get("description", ""),
            "location": item.get("location", ""),
            "status": item.get("status", "active"),
        }

    @staticmethod
    def _doctor_option(item: dict[str, Any]) -> dict[str, Any]:
        item_id = str(item["_id"])
        name = item.get("fullName", "")
        department_id = item.get("departmentId")
        if isinstance(department_id, ObjectId):
            department_value = str(department_id)
        elif isinstance(department_id, str):
            department_value = department_id
        else:
            department_value = ""
        return {
            "value": item_id,
            "label": name,
            "id": item_id,
            "name": name,
            "specialization": item.get("specialization", ""),
            "department_id": department_value,
        }
