from collections.abc import Awaitable, Callable
from inspect import isawaitable
from typing import Any, TypeVar, cast

from fastapi import HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from openai import APIConnectionError, APIError, APITimeoutError
from pymongo.errors import PyMongoError


T = TypeVar("T")


def error_response(
    *,
    status_code: int,
    code: str,
    message: str,
    details: Any = None,
) -> JSONResponse:
    payload: dict[str, Any] = {
        "success": False,
        "error": {
            "code": code,
            "message": message,
        },
    }

    if details is not None:
        payload["error"]["details"] = details

    return JSONResponse(status_code=status_code, content=payload)


async def run_route_safely(operation: Callable[[], T | Awaitable[T]]) -> T:
    try:
        result = operation()
        if isawaitable(result):
            return await cast(Awaitable[T], result)
        return cast(T, result)
    except HTTPException:
        raise
    except (APITimeoutError, APIConnectionError, APIError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Hệ thống AI đang bận, vui lòng thử lại sau.",
        ) from exc
    except PyMongoError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Không thể kết nối cơ sở dữ liệu, vui lòng thử lại sau.",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Hệ thống đang bận, vui lòng thử lại sau.",
        ) from exc


async def http_exception_handler(
    request: Request,
    exc: HTTPException,
) -> JSONResponse:
    return error_response(
        status_code=exc.status_code,
        code="HTTP_ERROR",
        message=str(exc.detail),
    )


async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    details = []
    for error in exc.errors():
        sanitized = {
            "loc": error.get("loc", []),
            "msg": error.get("msg", "Invalid value."),
            "type": error.get("type", "value_error"),
        }
        if "input" in error:
            sanitized["input"] = str(error["input"])
        details.append(sanitized)

    return error_response(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        code="VALIDATION_ERROR",
        message="Dữ liệu gửi lên không hợp lệ.",
        details=details,
    )


async def database_exception_handler(
    request: Request,
    exc: PyMongoError,
) -> JSONResponse:
    return error_response(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        code="DATABASE_UNAVAILABLE",
        message="Không thể kết nối cơ sở dữ liệu, vui lòng thử lại sau.",
    )


async def openai_exception_handler(
    request: Request,
    exc: Exception,
) -> JSONResponse:
    return error_response(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        code="AI_SERVICE_UNAVAILABLE",
        message="Hệ thống AI đang bận, vui lòng thử lại sau.",
    )


async def generic_exception_handler(
    request: Request,
    exc: Exception,
) -> JSONResponse:
    return error_response(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        code="INTERNAL_SERVER_ERROR",
        message="Hệ thống đang bận, vui lòng thử lại sau.",
    )
