"""
Staff API for church content, under /api/admin/content/.

Every content type uses the same building block (Resource): list with
search, add, edit, delete, and upload pictures or audio. Pictures are resized
and saved as WebP. Every change is written to the audit log by audit/signals.py.
"""

from datetime import timedelta
from pathlib import Path

from django.db import models
from django.db.models import Q
from django.urls import re_path
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from accounts.permissions import StaffPermission
from church.admin_api import MAX_IMAGE_BYTES, StaffAPIView
from church.images import optimise

from .live import live_status
from .models import (Album, AlbumItem, Branch, Enquiry, FaqItem, Leader, Ministry, Post, Sermon, SiteContent,
                     Testimony)

AUDIO_TYPES = {".mp3", ".m4a", ".aac", ".ogg", ".wav"}
MAX_AUDIO_BYTES = 80 * 1024 * 1024


def file_fields(model):
    return [f for f in model._meta.fields if isinstance(f, models.FileField)]


def make_serializer(model, read_only=(), validate=None, extras=None):
    """A serializer with every field except files, plus "<file>_url" for each file
    and any read-only extras ({name: function(obj)})."""
    files = file_fields(model)
    attrs = {}
    for name, fn in (extras or {}).items():
        attrs[name] = serializers.SerializerMethodField()
        attrs[f"get_{name}"] = (lambda f: lambda self, obj: f(obj))(fn)
    names = {fl.name for fl in model._meta.fields}
    for f in files:
        # "audio" next to an "audio_url" link field becomes "audio_file_url"
        key = f"{f.name}_url" if f"{f.name}_url" not in names else f"{f.name}_file_url"
        attrs[key] = serializers.SerializerMethodField()
        attrs[f"get_{key}"] = (lambda name: lambda self, obj: getattr(obj, name).url if getattr(obj, name)
                               else None)(f.name)
    if validate:
        attrs["validate"] = lambda self, data: validate(self, data)
    meta = type("Meta", (), {
        "model": model,
        "exclude": [f.name for f in files],
        "read_only_fields": [name for name in ("slug", "created_at", "updated_at", *read_only)
                             if any(fl.name == name for fl in model._meta.fields)],
    })
    attrs["Meta"] = meta
    return type(f"{model.__name__}AdminSerializer", (serializers.ModelSerializer,), attrs)


class Resource:
    """List/add/edit/delete/upload for one model, with one permission (or separate read and write ones)."""

    def __init__(self, path, model, perm, write_perm=None, *, search=(), filters=(), read_only=(), validate=None,
                 can_create=True, ordering=None, extras=None):
        self.path, self.model = path, model
        self.read_perm, self.write_perm = perm, write_perm or perm
        self.search, self.filters, self.ordering = search, filters, ordering
        self.can_create = can_create
        self.serializer = make_serializer(model, read_only, validate, extras)
        self.files = {f.name: f for f in file_fields(model)}

    def queryset(self, request):
        qs = self.model.objects.all()
        if self.ordering:
            qs = qs.order_by(*self.ordering)
        p = request.query_params
        if p.get("q") and self.search:
            match = Q()
            for field in self.search:
                match |= Q(**{f"{field}__icontains": p["q"].strip()})
            qs = qs.filter(match)
        for field in self.filters:
            if p.get(field) not in (None, ""):
                qs = qs.filter(**{field: p[field]})
        return qs

    def views(self):
        res = self
        perm = StaffPermission(self.read_perm, self.write_perm)

        class ListView(StaffAPIView):
            permission_classes = [perm]

            def get(self, request):
                return Response(res.serializer(res.queryset(request)[:500], many=True).data)

            def post(self, request):
                if not res.can_create:
                    return Response({"detail": "These can't be added here."}, status=405)
                s = res.serializer(data=request.data)
                s.is_valid(raise_exception=True)
                s.save()
                return Response(s.data, status=status.HTTP_201_CREATED)

        class DetailView(StaffAPIView):
            permission_classes = [perm]

            def get(self, request, pk):
                obj = res.model.objects.filter(pk=pk).first()
                return Response(res.serializer(obj).data) if obj else Response({"detail": "Not found."}, status=404)

            def patch(self, request, pk):
                obj = res.model.objects.filter(pk=pk).first()
                if not obj:
                    return Response({"detail": "Not found."}, status=404)
                s = res.serializer(obj, data=request.data, partial=True)
                s.is_valid(raise_exception=True)
                s.save()
                return Response(s.data)

            def delete(self, request, pk):
                obj = res.model.objects.filter(pk=pk).first()
                if not obj:
                    return Response({"detail": "Not found."}, status=404)
                for name in res.files:
                    if getattr(obj, name):
                        getattr(obj, name).delete(save=False)
                obj.delete()
                return Response(status=status.HTTP_204_NO_CONTENT)

        class FileView(StaffAPIView):
            """POST multipart {field, file} uploads; DELETE ?field= removes."""

            permission_classes = [StaffPermission(res.write_perm)]
            parser_classes = [MultiPartParser]

            def post(self, request, pk):
                obj = res.model.objects.filter(pk=pk).first()
                if not obj:
                    return Response({"detail": "Not found."}, status=404)
                name = request.data.get("field", "")
                if name not in res.files:
                    return Response({"field": ["Unknown file field."]}, status=400)
                stored, error = store_upload(res.files[name], request.data.get("file"))
                if error:
                    return Response({name: [error]}, status=400)
                if getattr(obj, name):
                    getattr(obj, name).delete(save=False)
                getattr(obj, name).save(stored.name, stored, save=True)
                return Response(res.serializer(obj).data)

            def delete(self, request, pk):
                obj = res.model.objects.filter(pk=pk).first()
                name = request.query_params.get("field", "")
                if not obj or name not in res.files:
                    return Response({"detail": "Not found."}, status=404)
                if getattr(obj, name):
                    getattr(obj, name).delete(save=False)
                    setattr(obj, name, None)
                    obj.save()
                return Response(res.serializer(obj).data)

        return ListView, DetailView, FileView

    def urls(self):
        ListView, DetailView, FileView = self.views()
        name = self.path.replace("/", "-")
        return [
            re_path(rf"^{self.path}/?$", ListView.as_view(), name=f"admin-content-{name}"),
            re_path(rf"^{self.path}/(?P<pk>\d+)/?$", DetailView.as_view(), name=f"admin-content-{name}-one"),
            re_path(rf"^{self.path}/(?P<pk>\d+)/files/?$", FileView.as_view(), name=f"admin-content-{name}-files"),
        ]


def store_upload(field, upload):
    """Check an uploaded file and prepare it for saving. Returns (file, error)."""
    if not upload:
        return None, "Choose a file to upload."
    if isinstance(field, models.ImageField):
        try:
            serializers.ImageField().run_validation(upload)
        except serializers.ValidationError:
            return None, "Please choose a picture (JPG, PNG or WebP)."
        if upload.size > MAX_IMAGE_BYTES * 2:
            return None, "Please choose a picture smaller than 10 MB."
        return optimise(upload), None
    if Path(upload.name).suffix.lower() not in AUDIO_TYPES:
        return None, "Please choose an audio file (MP3 or M4A)."
    if upload.size > MAX_AUDIO_BYTES:
        return None, "Please choose an audio file smaller than 80 MB."
    return upload, None


def testimony_rules(serializer, data):
    instance = serializer.instance
    consent = data.get("consent", getattr(instance, "consent", False))
    if data.get("status", getattr(instance, "status", "pending")) == "approved" and not consent:
        raise serializers.ValidationError(
            {"status": "This can only be published if the person agreed to it being shown on the website."})
    if data.get("is_featured") and data.get("status", getattr(instance, "status", "")) != "approved":
        data["is_featured"] = False
    return data


RESOURCES = [
    Resource("leaders", Leader, "content.edit", search=("name", "title")),
    Resource("ministries", Ministry, "content.edit", search=("name", "summary", "leader_name")),
    Resource("branches", Branch, "content.edit", search=("name", "city", "country", "address")),
    Resource("faqs", FaqItem, "content.edit", filters=("section",), search=("question",)),
    Resource("sermons", Sermon, "sermons.edit", search=("title", "speaker", "series", "topic", "scripture")),
    Resource("posts", Post, "posts.edit", filters=("kind",), search=("title", "topic", "summary"),
             extras={"kind_label": lambda o: o.get_kind_display()}),
    Resource("albums", Album, "gallery.edit", search=("title", "category"),
             extras={"count": lambda o: o.items.count(), "event_title": lambda o: o.event.title if o.event else ""}),
    Resource("album-items", AlbumItem, "gallery.edit", filters=("album",), ordering=("sort_order", "id")),
    Resource("testimonies", Testimony, "testimonies.review", filters=("status",), search=("name", "title", "body"),
             read_only=("submitted_at", "published_at"), validate=testimony_rules,
             ordering=("status", "-submitted_at"), extras={"display_name": lambda o: o.display_name}),
    Resource("enquiries", Enquiry, "enquiries.view", "enquiries.edit", filters=("status", "kind"),
             search=("name", "phone", "email", "message"), can_create=False,
             read_only=("kind", "ministry", "branch", "name", "phone", "email", "visit_date", "message",
                        "created_at"),
             extras={"kind_label": lambda o: o.get_kind_display(),
                     "ministry_name": lambda o: o.ministry.name if o.ministry else "",
                     "branch_name": lambda o: o.branch.name if o.branch else ""}),
]


# ---------------------------------------------------------------- page text, live stream, bulk photo upload


SiteContentAdminSerializer = make_serializer(SiteContent)
LIVE_FIELDS = ["live_now", "live_until", "live_url", "live_title", "youtube_channel_id"]


class SiteContentView(StaffAPIView):
    """GET, PATCH /api/admin/content/site — welcome, about, visit and legal text."""

    permission_classes = [StaffPermission("content.edit")]

    def get(self, request):
        return Response(SiteContentAdminSerializer(SiteContent.load()).data)

    def patch(self, request):
        s = SiteContentAdminSerializer(SiteContent.load(), data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
        return Response(s.data)


class SiteContentFiles(StaffAPIView):
    """POST multipart {field: hero_image, file}, DELETE ?field=hero_image"""

    permission_classes = [StaffPermission("content.edit")]
    parser_classes = [MultiPartParser]

    def post(self, request):
        c = SiteContent.load()
        field = SiteContent._meta.get_field("hero_image")
        stored, error = store_upload(field, request.data.get("file"))
        if error:
            return Response({"hero_image": [error]}, status=400)
        if c.hero_image:
            c.hero_image.delete(save=False)
        c.hero_image.save(stored.name, stored, save=True)
        return Response(SiteContentAdminSerializer(c).data)

    def delete(self, request):
        c = SiteContent.load()
        if c.hero_image:
            c.hero_image.delete(save=False)
            c.hero_image = None
            c.save()
        return Response(SiteContentAdminSerializer(c).data)


class LiveSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteContent
        fields = LIVE_FIELDS


class LiveAdminView(StaffAPIView):
    """GET, PATCH /api/admin/content/live — switch the "Live now" badge on or off."""

    permission_classes = [StaffPermission("live.edit")]

    def get(self, request):
        c = SiteContent.load()
        return Response({**LiveSerializer(c).data, "status": live_status(c)})

    def patch(self, request):
        c = SiteContent.load()
        data = dict(request.data)
        # Switching on without an end time (or with one already past): the badge goes off by itself after three hours
        until = serializers.DateTimeField(allow_null=True).to_internal_value(data["live_until"]) \
            if data.get("live_until") else None
        if data.get("live_now") and (until is None or until <= timezone.now()):
            data["live_until"] = (timezone.now() + timedelta(hours=3)).isoformat()
        if data.get("live_now") is False:
            data["live_until"] = None
        s = LiveSerializer(c, data=data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
        return Response({**s.data, "status": live_status(c)})


class AlbumPhotos(StaffAPIView):
    """POST multipart files=[...] /api/admin/content/albums/<id>/photos — add many photos at once."""

    permission_classes = [StaffPermission("gallery.edit")]
    parser_classes = [MultiPartParser]

    def post(self, request, pk):
        album = Album.objects.filter(pk=pk).first()
        if not album:
            return Response({"detail": "Album not found."}, status=404)
        field = AlbumItem._meta.get_field("image")
        added, errors = 0, []
        start = (album.items.order_by("-sort_order").values_list("sort_order", flat=True).first() or 0) + 1
        for n, upload in enumerate(request.FILES.getlist("files")[:60]):
            stored, error = store_upload(field, upload)
            if error:
                errors.append(f"{upload.name}: {error}")
                continue
            item = AlbumItem(album=album, sort_order=start + n)
            item.image.save(stored.name, stored, save=True)
            added += 1
        return Response({"added": added, "errors": errors}, status=201 if added else 400)


def urlpatterns():
    patterns = [
        re_path(r"^site/?$", SiteContentView.as_view(), name="admin-content-site"),
        re_path(r"^site/files/?$", SiteContentFiles.as_view(), name="admin-content-site-files"),
        re_path(r"^live/?$", LiveAdminView.as_view(), name="admin-content-live"),
        re_path(r"^albums/(?P<pk>\d+)/photos/?$", AlbumPhotos.as_view(), name="admin-content-album-photos"),
    ]
    for resource in RESOURCES:
        patterns += resource.urls()
    return patterns
