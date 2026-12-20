"""
Public API for church content, under /api/content/.

Only published items are returned, and scheduled items only once their time
has come. Testimonies and enquiries sent from the website are stored for staff
and never shown until staff approve them.
"""

from django.db.models import Q
from rest_framework import status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from config.api import paginate

from .live import live_status
from .models import Album, Branch, Leader, Ministry, Post, Sermon, SiteContent, Testimony
from .serializers import (AlbumDetailSerializer, AlbumSerializer, BranchDetailSerializer, BranchSerializer,
                          EnquirySerializer, LeaderDetailSerializer, LeaderSerializer, MinistryDetailSerializer,
                          MinistrySerializer, PostDetailSerializer, PostSerializer, SermonDetailSerializer,
                          SermonSerializer, SiteContentSerializer, TestimonySerializer, TestimonySubmitSerializer)


class PublicView(APIView):
    authentication_classes = []


def not_found(what):
    return Response({"detail": f"{what} not found."}, status=status.HTTP_404_NOT_FOUND)


class SiteContentView(PublicView):
    """GET /api/content/site — text for the home, about and visit pages, FAQs and the live badge."""

    def get(self, request):
        return Response(SiteContentSerializer(SiteContent.load()).data)


class LiveView(PublicView):
    """GET /api/content/live — {live, url, title}. The header asks this every few minutes."""

    def get(self, request):
        return Response(live_status())


class ListDetail(PublicView):
    """A published list, and one item by its slug."""

    model = None
    list_serializer = None
    detail_serializer = None
    label = "Item"

    def queryset(self):
        return self.model.objects.published()

    def get(self, request, slug=None):
        qs = self.queryset()
        if slug is None:
            return Response(self.list_serializer(qs, many=True).data)
        obj = qs.filter(slug=slug).first()
        return Response(self.detail_serializer(obj).data) if obj else not_found(self.label)


class LeaderView(ListDetail):
    model, list_serializer, detail_serializer, label = Leader, LeaderSerializer, LeaderDetailSerializer, "Leader"


class MinistryView(ListDetail):
    model, list_serializer, detail_serializer, label = Ministry, MinistrySerializer, MinistryDetailSerializer, "Ministry"


class AlbumView(ListDetail):
    model, list_serializer, detail_serializer, label = Album, AlbumSerializer, AlbumDetailSerializer, "Album"

    def queryset(self):
        return super().queryset().prefetch_related("items")


class BranchView(ListDetail):
    """GET /api/content/branches?q=harare — search by name, city, country or address."""

    model, list_serializer, detail_serializer, label = Branch, BranchSerializer, BranchDetailSerializer, "Branch"

    def queryset(self):
        qs = super().queryset()
        q = self.request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(country__icontains=q)
                           | Q(address__icontains=q))
        return qs


class SermonList(PublicView):
    """GET /api/content/sermons ?q= ?speaker= ?series= ?topic= ?year= ?page= — newest first."""

    def get(self, request):
        p = request.query_params
        qs = Sermon.objects.published()
        if p.get("q"):
            q = p["q"].strip()
            qs = qs.filter(Q(title__icontains=q) | Q(summary__icontains=q) | Q(scripture__icontains=q)
                           | Q(speaker__icontains=q) | Q(series__icontains=q) | Q(topic__icontains=q))
        for field in ("speaker", "series", "topic"):
            if p.get(field):
                qs = qs.filter(**{field: p[field]})
        if p.get("year", "").isdigit():
            qs = qs.filter(preached_on__year=int(p["year"]))
        everything = Sermon.objects.published()
        filters = {
            "speakers": sorted({s for s in everything.values_list("speaker", flat=True) if s}),
            "series": sorted({s for s in everything.values_list("series", flat=True) if s}),
            "topics": sorted({s for s in everything.values_list("topic", flat=True) if s}),
            "years": sorted({d.year for d in everything.values_list("preached_on", flat=True)}, reverse=True),
        }
        return paginate(request, qs, SermonSerializer, extra={"filters": filters}, default_size=12)


class SermonDetail(PublicView):
    """GET /api/content/sermons/<slug> — with up to three related sermons."""

    def get(self, request, slug):
        sermon = Sermon.objects.published().filter(slug=slug).first()
        if sermon is None:
            return not_found("Sermon")
        others = Sermon.objects.published().exclude(pk=sermon.pk)
        related = []
        for match in (Q(series=sermon.series) if sermon.series else None,
                      Q(topic=sermon.topic) if sermon.topic else None,
                      Q(speaker=sermon.speaker) if sermon.speaker else None,
                      Q()):
            if match is None:
                continue
            for s in others.filter(match).exclude(pk__in=[r.pk for r in related])[: 3 - len(related)]:
                related.append(s)
            if len(related) >= 3:
                break
        data = SermonDetailSerializer(sermon).data
        data["related"] = SermonSerializer(related, many=True).data
        return Response(data)


class LatestSermon(PublicView):
    """GET /api/content/sermons/latest — the featured sermon, or the newest one."""

    def get(self, request):
        qs = Sermon.objects.published()
        sermon = qs.filter(is_featured=True).first() or qs.first()
        return Response(SermonSerializer(sermon).data if sermon else None)


class PostList(PublicView):
    """GET /api/content/posts ?kind= ?topic= ?q= ?page= — newest first."""

    def get(self, request):
        p = request.query_params
        qs = Post.objects.published()
        if p.get("kind"):
            qs = qs.filter(kind=p["kind"])
        if p.get("topic"):
            qs = qs.filter(topic=p["topic"])
        if p.get("q"):
            q = p["q"].strip()
            qs = qs.filter(Q(title__icontains=q) | Q(summary__icontains=q) | Q(body__icontains=q)
                           | Q(scripture_ref__icontains=q))
        everything = Post.objects.published()
        extra = {
            "kinds": [{"value": v, "label": l} for v, l in Post.KINDS
                      if everything.filter(kind=v).exists()],
            "topics": sorted({t for t in everything.values_list("topic", flat=True) if t}),
        }
        return paginate(request, qs, PostSerializer, extra=extra, default_size=12)


class PostDetail(PublicView):
    def get(self, request, slug):
        post = Post.objects.published().filter(slug=slug).first()
        if post is None:
            return not_found("Article")
        data = PostDetailSerializer(post).data
        more = Post.objects.published().filter(kind=post.kind).exclude(pk=post.pk)[:3]
        data["more"] = PostSerializer(more, many=True).data
        return Response(data)


class TestimonyView(PublicView):
    """
    GET  /api/content/testimonies ?featured=1 — approved testimonies only
    POST /api/content/testimonies — send one in; staff review it before anything is shown
    """

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "testimonies"

    def get_throttles(self):
        return super().get_throttles() if self.request.method == "POST" else []

    def get(self, request):
        qs = Testimony.public()
        if request.query_params.get("featured"):
            qs = qs.filter(is_featured=True)
        return paginate(request, qs, TestimonySerializer, default_size=12)

    def post(self, request):
        s = TestimonySubmitSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        s.save()
        return Response({"ok": True}, status=status.HTTP_201_CREATED)


class EnquiryCreate(PublicView):
    """POST /api/content/enquiries — plan a visit, join a ministry, contact a branch, or a general question."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "enquiries"

    def post(self, request):
        s = EnquirySerializer(data=request.data)
        s.is_valid(raise_exception=True)
        s.save()
        return Response({"ok": True}, status=status.HTTP_201_CREATED)
