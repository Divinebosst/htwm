from datetime import timezone as dt_timezone

from django.http import HttpResponse
from django.utils import timezone
from rest_framework import generics, mixins, viewsets
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import Event, EventQuerySet, EventRedirect, GivingCategory, ServiceTime, SiteSettings
from .serializers import (
    EventSerializer,
    GivingCategorySerializer,
    PrayerRequestCreateSerializer,
    ServiceTimeSerializer,
    SiteSettingsSerializer,
)


class SiteSettingsView(APIView):
    """GET /api/settings — contact and giving details."""

    def get(self, request):
        return Response(SiteSettingsSerializer(SiteSettings.load()).data)


class ServiceTimeList(generics.ListAPIView):
    """GET /api/services — weekly service times."""

    serializer_class = ServiceTimeSerializer
    pagination_class = None

    def get_queryset(self):
        return ServiceTime.objects.filter(is_active=True)


class EventViewSet(viewsets.ReadOnlyModelViewSet):
    """
    GET /api/events               upcoming events (soonest first)
    GET /api/events?when=past     past events (latest first)
    GET /api/events?limit=3       only the first few
    GET /api/events/<slug>        one event
    """

    serializer_class = EventSerializer
    lookup_field = "slug"
    pagination_class = None

    def retrieve(self, request, *args, **kwargs):
        slug = kwargs.get("slug", "")
        event = Event.objects.published().filter(slug=slug).first()
        if event is None:
            # An old address (e.g. "sample-…"): answer with the event; the website redirects to its new address
            redirect = EventRedirect.objects.select_related("event").filter(old_slug=slug).first()
            event = redirect.event if redirect and redirect.event.is_published else None
        if event is None:
            return Response({"detail": "Event not found."}, status=404)
        return Response(self.get_serializer(event).data)

    def get_queryset(self):
        qs = Event.objects.published().select_related("branch")
        if self.action != "list":
            return qs
        if self.request.query_params.get("when") == "past":
            qs = qs.past()
        else:
            qs = qs.upcoming()
        try:
            limit = int(self.request.query_params.get("limit", 0))
        except ValueError:
            limit = 0
        return qs[: min(limit, 100)] if limit > 0 else qs[:100]


class GivingCategoryList(generics.ListAPIView):
    """GET /api/giving-categories"""

    serializer_class = GivingCategorySerializer
    pagination_class = None

    def get_queryset(self):
        return GivingCategory.objects.filter(is_active=True)


class PrayerRequestCreate(mixins.CreateModelMixin, generics.GenericAPIView):
    """POST /api/prayer-requests"""

    serializer_class = PrayerRequestCreateSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "prayer"

    def post(self, request, *args, **kwargs):
        return self.create(request, *args, **kwargs)


def _ics_text(value):
    return (value or "").replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def event_ics(request, slug):
    """GET /api/events/<slug>/ics — the event as a calendar file (phones, Outlook, Apple Calendar)."""
    event = Event.objects.published().filter(slug=slug).first()
    if event is None:
        redirect = EventRedirect.objects.select_related("event").filter(old_slug=slug).first()
        event = redirect.event if redirect and redirect.event.is_published else None
    if event is None:
        return HttpResponse("Event not found.", status=404, content_type="text/plain")
    fmt = "%Y%m%dT%H%M%SZ"
    start = event.starts_at.astimezone(dt_timezone.utc)
    end = (event.ends_at or event.starts_at + EventQuerySet.ASSUMED_LENGTH).astimezone(dt_timezone.utc)
    site = request.build_absolute_uri("/").rstrip("/")
    lines = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Heal The World Ministries International//Events//EN",
        "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
        f"UID:event-{event.pk}@healtheworldministries", f"DTSTAMP:{timezone.now().astimezone(dt_timezone.utc):{fmt}}",
        f"DTSTART:{start:{fmt}}", f"DTEND:{end:{fmt}}", f"SUMMARY:{_ics_text(event.title)}",
        f"DESCRIPTION:{_ics_text(event.summary)}", f"LOCATION:{_ics_text(event.location)}",
        f"URL:{site}/events/{event.slug}", "END:VEVENT", "END:VCALENDAR",
    ]
    response = HttpResponse("\r\n".join(lines) + "\r\n", content_type="text/calendar; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{event.slug[:60]}.ics"'
    return response
