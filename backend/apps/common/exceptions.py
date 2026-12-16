from rest_framework import status
from rest_framework.views import exception_handler


def tuula_exception_handler(exc, context):
    """Normalize DRF errors into Tuula's canonical error envelope."""
    response = exception_handler(exc, context)
    if response is None:
        return None

    request = context.get("request")
    request_id = getattr(request, "request_id", None)

    code_map = {
        status.HTTP_400_BAD_REQUEST: "validation_error",
        status.HTTP_401_UNAUTHORIZED: "authentication_required",
        status.HTTP_403_FORBIDDEN: "permission_denied",
        status.HTTP_404_NOT_FOUND: "not_found",
        status.HTTP_409_CONFLICT: "conflict",
        status.HTTP_429_TOO_MANY_REQUESTS: "rate_limited",
    }
    error_code = code_map.get(response.status_code, "api_error")

    detail = response.data
    message = "Request failed."
    details = {}
    if isinstance(detail, dict):
        if "detail" in detail:
            message = str(detail["detail"])
            details = {k: v for k, v in detail.items() if k != "detail"}
        else:
            message = "Validation failed."
            details = detail
    elif isinstance(detail, list) and detail:
        message = str(detail[0])
        details = {"non_field_errors": detail}

    response.data = {
        "error": {
            "code": error_code,
            "message": message,
            "details": details,
            "request_id": request_id,
        }
    }
    return response
