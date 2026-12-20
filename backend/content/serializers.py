from rest_framework import serializers

from church.models import Event, plausible_phone

from .live import live_status
from .models import (Album, AlbumItem, Branch, Enquiry, FaqItem, Leader, Ministry, Post, Sermon, SiteContent,
                     Testimony, lines, youtube_id, youtube_thumbnail)


def file_url(field):
    return field.url if field else None


def paragraphs(text):
    return [p.strip() for p in (text or "").split("\n\n") if p.strip()]


class SiteContentSerializer(serializers.BaseSerializer):
    def to_representation(self, c):
        return {
            "hero": {
                "intro": c.hero_intro,
                "image_url": file_url(c.hero_image),
                "image_alt": c.hero_image_alt,
                "video_id": youtube_id(c.hero_video_url),
            },
            "about": {
                "welcome_heading": c.welcome_heading,
                "welcome": paragraphs(c.welcome_text),
                "mission": c.mission,
                "vision": c.vision,
                "history": paragraphs(c.history),
                "beliefs": paragraphs(c.beliefs),
            },
            "visit": {
                "intro": c.visit_intro,
                "what_to_expect": paragraphs(c.what_to_expect),
                "parking": paragraphs(c.parking),
                "children": paragraphs(c.children),
                "accessibility": paragraphs(c.accessibility),
                "faqs": [{"question": f.question, "answer": f.answer}
                         for f in FaqItem.objects.published().filter(section="visit")],
            },
            "giving_faqs": [{"question": f.question, "answer": f.answer}
                            for f in FaqItem.objects.published().filter(section="giving")],
            "live": live_status(c),
            "legal": {"privacy": paragraphs(c.privacy_policy), "terms": paragraphs(c.terms)},
            "updated_at": c.updated_at,
        }


class LeaderSerializer(serializers.ModelSerializer):
    photo_url = serializers.SerializerMethodField()

    class Meta:
        model = Leader
        fields = ["slug", "name", "title", "role", "summary", "photo_url"]

    def get_photo_url(self, obj):
        return file_url(obj.photo)


class LeaderDetailSerializer(LeaderSerializer):
    biography = serializers.SerializerMethodField()
    ministry = serializers.SerializerMethodField()

    class Meta(LeaderSerializer.Meta):
        fields = LeaderSerializer.Meta.fields + ["biography", "ministry"]

    def get_biography(self, obj):
        return paragraphs(obj.biography)

    def get_ministry(self, obj):
        return paragraphs(obj.ministry)


class SermonSerializer(serializers.ModelSerializer):
    video_id = serializers.CharField(read_only=True)
    thumbnail_url = serializers.SerializerMethodField()
    audio_src = serializers.SerializerMethodField()

    class Meta:
        model = Sermon
        fields = ["slug", "title", "speaker", "series", "topic", "scripture", "preached_on", "summary", "video_id",
                  "thumbnail_url", "audio_src", "is_featured"]

    def get_thumbnail_url(self, obj):
        return file_url(obj.thumbnail) or youtube_thumbnail(obj.youtube_url) or None

    def get_audio_src(self, obj):
        return file_url(obj.audio) or obj.audio_url or None


class SermonDetailSerializer(SermonSerializer):
    description = serializers.SerializerMethodField()

    class Meta(SermonSerializer.Meta):
        fields = SermonSerializer.Meta.fields + ["description", "youtube_url"]

    def get_description(self, obj):
        return paragraphs(obj.description)


class MinistrySerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    meeting_times = serializers.SerializerMethodField()

    class Meta:
        model = Ministry
        fields = ["id", "slug", "name", "summary", "image_url", "leader_name", "meeting_times"]

    def get_image_url(self, obj):
        return file_url(obj.image)

    def get_meeting_times(self, obj):
        return lines(obj.meeting_times)


class MinistryDetailSerializer(MinistrySerializer):
    description = serializers.SerializerMethodField()

    class Meta(MinistrySerializer.Meta):
        fields = MinistrySerializer.Meta.fields + ["description"]

    def get_description(self, obj):
        return paragraphs(obj.description)


class BranchSerializer(serializers.ModelSerializer):
    photo_url = serializers.SerializerMethodField()
    service_times = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()

    class Meta:
        model = Branch
        fields = ["id", "slug", "name", "country", "city", "address", "maps_url", "pastor_name", "phone", "whatsapp",
                  "email", "service_times", "photo_url"]

    def get_photo_url(self, obj):
        return file_url(obj.photo)

    def get_service_times(self, obj):
        return lines(obj.service_times)

    def get_phone(self, obj):
        return obj.phone if plausible_phone(obj.phone) else ""


class BranchEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = ["slug", "title", "starts_at", "ends_at", "location"]


class BranchDetailSerializer(BranchSerializer):
    description = serializers.SerializerMethodField()
    events = serializers.SerializerMethodField()

    class Meta(BranchSerializer.Meta):
        fields = BranchSerializer.Meta.fields + ["description", "events"]

    def get_description(self, obj):
        return paragraphs(obj.description)

    def get_events(self, obj):
        return BranchEventSerializer(Event.objects.published().upcoming().filter(branch=obj)[:6], many=True).data


class PostSerializer(serializers.ModelSerializer):
    kind_label = serializers.CharField(source="get_kind_display")
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ["slug", "title", "kind", "kind_label", "topic", "summary", "scripture_ref", "image_url", "author",
                  "publish_at", "is_featured"]

    def get_image_url(self, obj):
        return file_url(obj.image)


class PostDetailSerializer(PostSerializer):
    body = serializers.SerializerMethodField()

    class Meta(PostSerializer.Meta):
        fields = PostSerializer.Meta.fields + ["scripture_text", "body"]

    def get_body(self, obj):
        return paragraphs(obj.body)


class AlbumItemSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    video_id = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = AlbumItem
        fields = ["id", "image_url", "video_id", "thumbnail_url", "caption"]

    def get_image_url(self, obj):
        return file_url(obj.image)

    def get_video_id(self, obj):
        return youtube_id(obj.video_url) or None

    def get_thumbnail_url(self, obj):
        return file_url(obj.image) or youtube_thumbnail(obj.video_url) or None


def album_cover(album):
    if album.cover:
        return album.cover.url
    first = album.items.all()[:1]
    for item in first:
        return file_url(item.image) or youtube_thumbnail(item.video_url) or None
    return None


class AlbumSerializer(serializers.ModelSerializer):
    cover_url = serializers.SerializerMethodField()
    count = serializers.SerializerMethodField()

    class Meta:
        model = Album
        fields = ["slug", "title", "category", "happened_on", "cover_url", "count"]

    def get_cover_url(self, obj):
        return album_cover(obj)

    def get_count(self, obj):
        return obj.items.count()


class AlbumDetailSerializer(AlbumSerializer):
    items = AlbumItemSerializer(many=True, read_only=True)
    event = serializers.SerializerMethodField()

    class Meta(AlbumSerializer.Meta):
        fields = AlbumSerializer.Meta.fields + ["description", "items", "event"]

    def get_event(self, obj):
        e = obj.event
        return {"slug": e.slug, "title": e.title} if e and e.is_published else None


class TestimonySerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="display_name")
    video_id = serializers.SerializerMethodField()

    class Meta:
        model = Testimony
        fields = ["id", "name", "title", "body", "video_id", "is_featured", "published_at"]

    def get_video_id(self, obj):
        return youtube_id(obj.video_url) or None


class HoneypotMixin(serializers.Serializer):
    # A field people never see. Bots fill it in; those submissions are refused.
    website = serializers.CharField(required=False, allow_blank=True, write_only=True)

    def validate_website(self, value):
        if value:
            raise serializers.ValidationError("Leave this field empty.")
        return value


class TestimonySubmitSerializer(HoneypotMixin, serializers.ModelSerializer):
    body = serializers.CharField(max_length=4000, min_length=20, trim_whitespace=True,
                                 error_messages={"min_length": "Please tell us a little more (at least 20 letters)."})
    consent = serializers.BooleanField()

    class Meta:
        model = Testimony
        fields = ["name", "contact", "is_anonymous", "title", "body", "video_url", "consent", "website"]

    def validate(self, attrs):
        attrs.pop("website", None)
        if not attrs.get("is_anonymous") and not attrs.get("name", "").strip():
            raise serializers.ValidationError({"name": "Add your name, or choose to share anonymously."})
        return attrs

    def create(self, validated):
        # Always waits for staff review, whatever was sent
        return Testimony.objects.create(**validated, status="pending", is_featured=False)


class EnquirySerializer(HoneypotMixin, serializers.ModelSerializer):
    ministry = serializers.SlugRelatedField(slug_field="slug", queryset=Ministry.objects.published(), required=False,
                                            allow_null=True)
    branch = serializers.SlugRelatedField(slug_field="slug", queryset=Branch.objects.published(), required=False,
                                          allow_null=True)

    class Meta:
        model = Enquiry
        fields = ["kind", "ministry", "branch", "name", "phone", "email", "visit_date", "message", "website"]

    def validate(self, attrs):
        attrs.pop("website", None)
        if not attrs.get("phone", "").strip() and not attrs.get("email", "").strip():
            raise serializers.ValidationError({"phone": "Add a phone number or email so we can reply."})
        return attrs
