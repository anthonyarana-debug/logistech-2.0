import uuid
from datetime import datetime, time, timedelta

from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.boxes.models import Box, BoxEvent, Receipt
from apps.catalog.models import Category, Product
from apps.organizations.models import Branch, Company

from .api import PrivateUserThrottle, ResourcePermission, is_global
from .operations_messages import text


class OverviewView(APIView):
    permission_classes = [IsAuthenticated, ResourcePermission]
    throttle_classes = [PrivateUserThrottle]
    operator_write = False

    def get(self, request):
        params = request.query_params
        if any(k != "company" or len(params.getlist(k)) != 1 for k in params):
            raise ValidationError({"filtros": text("invalid_filters")})
        company = request.user.company_id
        global_actor = is_global(request.user)
        if "company" in params:
            try:
                company = uuid.UUID(params["company"])
            except ValueError:
                raise ValidationError({"company": text("invalid_filters")}) from None
            if not global_actor and company != request.user.company_id:
                raise PermissionDenied(text("scope_denied"))
        models = {
            "branches": Branch,
            "products": Product,
            "categories": Category,
            "boxes": Box,
            "receipts": Receipt,
            "events": BoxEvent,
        }
        if request.user.role != User.Role.OPERATOR:
            models["users"] = User
        counts = {}
        for key, model in models.items():
            query = model.objects.all()
            if company:
                query = query.filter(company_id=company)
            counts[key] = query.count()
        if global_actor:
            counts["companies"] = (
                Company.objects.filter(pk=company).count() if company else Company.objects.count()
            )
        response = Response(
            {
                "role": request.user.role,
                "company": str(company) if company else None,
                "counts": counts,
            }
        )
        response["Cache-Control"] = "no-store"
        return response


class ActivityOverviewView(APIView):
    permission_classes = [IsAuthenticated, ResourcePermission]
    throttle_classes = [PrivateUserThrottle]

    def get(self, request):
        if not is_global(request.user):
            raise PermissionDenied(text("scope_denied"))
        params = request.query_params
        if any(
            key not in {"company", "branch"} or len(params.getlist(key)) != 1 for key in params
        ):
            raise ValidationError({"filtros": text("invalid_filters")})
        scope = {}
        for key in params:
            try:
                scope[f"{key}_id"] = uuid.UUID(params[key])
            except ValueError:
                raise ValidationError({key: text("invalid_filters")}) from None
        if "branch_id" in scope:
            branch = Branch.objects.filter(pk=scope["branch_id"])
            if "company_id" in scope:
                branch = branch.filter(company_id=scope["company_id"])
            if not branch.exists():
                raise ValidationError({"branch": text("invalid_filters")})

        as_of = timezone.now()
        tz = timezone.get_default_timezone()
        today = timezone.localdate(as_of, timezone=tz)
        days = [today - timedelta(days=offset) for offset in range(6, -1, -1)]
        since = datetime.combine(days[0], time.min, tzinfo=tz)
        receipts = Receipt.objects.filter(**scope, created_at__gte=since, created_at__lte=as_of)
        daily = dict(
            receipts.annotate(day=TruncDate("created_at", tzinfo=tz))
            .order_by()
            .values_list("day")
            .annotate(total=Count("pk"))
        )
        statuses = dict(
            Box.objects.filter(**scope).order_by().values_list("status").annotate(total=Count("pk"))
        )
        branches = (
            receipts.values("branch_id", "branch__name", "company__name")
            .annotate(count=Count("pk"))
            .order_by("-count", "branch__name", "branch_id")[:8]
        )
        events = (
            BoxEvent.objects.filter(**scope)
            .order_by("-created_at", "-id")
            .values(
                "id", "box", "internal_id", "event_type", "outcome", "branch__name", "created_at",
            )
        )[:6]
        response = Response(
            {
                "as_of": as_of.isoformat(),
                "time_zone": str(tz),
                "box_status": {status: statuses.get(status, 0) for status in Box.Status.values},
                "daily_receipts": [
                    {"day": day.isoformat(), "count": daily.get(day, 0)} for day in days
                ],
                "branch_receipts": [
                    {"id": entry["branch_id"], "branch": entry["branch__name"],
                     "company": entry["company__name"], "count": entry["count"]}
                    for entry in branches
                ],
                "recent_events": [
                    {"id": entry["id"], "box": entry["box"], "internal_id": entry["internal_id"],
                     "type": entry["event_type"], "outcome": entry["outcome"],
                     "branch": entry["branch__name"], "at": entry["created_at"].isoformat()}
                    for entry in events
                ],
            }
        )
        response["Cache-Control"] = "no-store"
        return response
