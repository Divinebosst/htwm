"""
Church content managed by staff in the admin: page text (welcome, about,
plan your visit, live stream), leaders, sermons, ministries, testimonies,
branches, devotionals and news, the photo gallery, FAQs and enquiries.

Anything with "is_published" stays off the website until staff publish it;
items with "publish_at" appear on their own at that time (scheduled publishing).
Nothing a visitor sends in (testimonies, enquiries) is ever published
automatically.
"""

import re

from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone
from django.utils.text import slugify

YOUTUBE_ID = re.compile(
    r"(?:youtu\.be/|youtube(?:-nocookie)?\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/|live/|v/))([A-Za-z0-9_-]{11})"
)


def youtube_id(url):
    """The 11-character video ID in any common YouTube link, or ""."""
    match = YOUTUBE_ID.search(url or "")
    return match.group(1) if match else ""


def youtube_thumbnail(url):
    vid = youtube_id(url)
    return f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg" if vid else ""


def unique_slug(instance, text, max_length=150):
    base = slugify(text)[:max_length] or "item"
    model = type(instance)
    slug, n = base, 2
    while model.objects.filter(slug=slug).exclude(pk=instance.pk).exists():
        slug = f"{base}-{n}"
        n += 1
    return slug


def lines(text):
    return [line.strip() for line in (text or "").splitlines() if line.strip()]


class PublishedQuerySet(models.QuerySet):
    def published(self, now=None):
        qs = self.filter(is_published=True)
        if any(f.name == "publish_at" for f in self.model._meta.fields):
            qs = qs.filter(publish_at__lte=now or timezone.now())
        return qs


class SluggedModel(models.Model):
    """Gets a web-address name from its title the first time it is saved."""

    slug = models.SlugField(max_length=160, unique=True, blank=True, help_text="Used in the web address.")
    slug_source = "title"

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, getattr(self, self.slug_source))
        super().save(*args, **kwargs)


# ---------------------------------------------------------------- page text


DEFAULT_WELCOME = (
    "Heal The World Ministries International, home of Omega Family Church, is led by Apostle Chrispen Mahovo "
    "and Prophetess Yvonne Mahovo.\n\n"
    "We believe that Jesus Christ is the same yesterday, today and forever, and that the power that healed the "
    "sick in the Bible still heals today. Every service is a place to worship, hear the Word and receive prayer "
    "for healing and deliverance."
)


class SiteContent(models.Model):
    """One row only. Text and pictures for the home, about and visit pages, and the live stream."""

    # Home page welcome
    hero_intro = models.TextField(
        max_length=400,
        default="A family of believers who expect God to move. Come as you are and receive healing, freedom and "
        "a new beginning in Christ.",
        help_text="The sentence under “Changing lives. Reviving nations.”",
    )
    hero_image = models.ImageField(upload_to="site/", blank=True,
                                   help_text="Optional photo for the home page welcome (e.g. a service).")
    hero_image_alt = models.CharField(max_length=200, blank=True, help_text="Describe the photo for screen readers.")
    hero_video_url = models.URLField(blank=True,
                                     help_text="Optional YouTube link. Visitors tap the photo to play it.")
    # About
    welcome_heading = models.CharField(max_length=140, default="A ministry of healing for families and nations")
    welcome_text = models.TextField(default=DEFAULT_WELCOME, help_text="Blank lines start a new paragraph.")
    mission = models.TextField(
        default="To carry the healing message of the Gospel to individuals, families, communities and nations.",
    )
    vision = models.CharField(max_length=200, default="Changing lives, reviving nations")
    history = models.TextField(blank=True, help_text="The church's story. Hidden on the website until filled in.")
    beliefs = models.TextField(blank=True,
                               help_text="What we believe, one belief per paragraph. Hidden until filled in.")
    # Plan your visit
    visit_intro = models.TextField(default="Everyone is welcome. Come early, find a seat, and expect God to meet you.")
    what_to_expect = models.TextField(blank=True, help_text="What happens in a service. Hidden until filled in.")
    parking = models.TextField(blank=True, help_text="Hidden until filled in.")
    children = models.TextField(blank=True, help_text="Children's church and facilities. Hidden until filled in.")
    accessibility = models.TextField(blank=True, help_text="Hidden until filled in.")
    # Live stream
    live_now = models.BooleanField(default=False, help_text="Turn on when a service is being streamed.")
    live_until = models.DateTimeField(null=True, blank=True,
                                      help_text="The live badge switches itself off at this time.")
    live_url = models.URLField(blank=True, help_text="Link to the live stream (YouTube or Facebook).")
    live_title = models.CharField(max_length=140, blank=True)
    youtube_channel_id = models.CharField(
        max_length=40, blank=True,
        validators=[RegexValidator(r"^UC[A-Za-z0-9_-]{20,30}$", "A YouTube channel ID starts with UC.")],
        help_text="Optional. With a YouTube API key on the server, the live badge turns on by itself.",
    )
    # Legal pages (drafts, to be reviewed by the church)
    privacy_policy = models.TextField(blank=True)
    terms = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = verbose_name_plural = "Website text and pictures"

    def __str__(self):
        return "Website text and pictures"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class FaqItem(models.Model):
    SECTIONS = [("visit", "Plan your visit"), ("giving", "Giving")]

    section = models.CharField(max_length=10, choices=SECTIONS, default="visit")
    question = models.CharField(max_length=200)
    answer = models.TextField()
    sort_order = models.PositiveSmallIntegerField(default=0, help_text="Lower numbers show first.")
    is_published = models.BooleanField(default=True)

    objects = PublishedQuerySet.as_manager()

    class Meta:
        ordering = ["section", "sort_order", "id"]
        verbose_name = "FAQ"

    def __str__(self):
        return self.question


# ---------------------------------------------------------------- people and groups


class Leader(SluggedModel):
    slug_source = "name"
    name = models.CharField(max_length=120)
    title = models.CharField(max_length=60, blank=True, help_text="e.g. Apostle, Prophetess, Pastor")
    role = models.CharField(max_length=140, blank=True, help_text="e.g. Founder and Senior Pastor")
    photo = models.ImageField(upload_to="leaders/", blank=True, help_text="A portrait, ideally 4:5.")
    summary = models.CharField(max_length=300, blank=True, help_text="One or two sentences for the leaders list.")
    biography = models.TextField(blank=True, help_text="Blank lines start a new paragraph.")
    ministry = models.TextField(blank=True, help_text="Their ministry and calling. Optional.")
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PublishedQuerySet.as_manager()

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return f"{self.title} {self.name}".strip()


class Ministry(SluggedModel):
    slug_source = "name"
    name = models.CharField(max_length=120, help_text="e.g. Youth Ministry")
    summary = models.CharField(max_length=240)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to="ministries/", blank=True)
    leader_name = models.CharField(max_length=120, blank=True, help_text="Who leads it.")
    meeting_times = models.TextField(blank=True, help_text="One per line, e.g. Saturdays 2:00 PM, church hall.")
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PublishedQuerySet.as_manager()

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name_plural = "ministries"

    def __str__(self):
        return self.name


class Branch(SluggedModel):
    slug_source = "name"
    name = models.CharField(max_length=120, help_text="e.g. Omega Family Church, Harare")
    country = models.CharField(max_length=60)
    city = models.CharField(max_length=80)
    address = models.TextField(max_length=300, blank=True)
    maps_url = models.URLField(max_length=500, blank=True, help_text="Google Maps link.")
    pastor_name = models.CharField(max_length=120, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    whatsapp = models.CharField(max_length=20, blank=True,
                                validators=[RegexValidator(r"^\d{8,15}$", "Digits only, with the country code.")],
                                help_text="Digits only with country code, e.g. 263775856800")
    email = models.EmailField(blank=True)
    service_times = models.TextField(blank=True, help_text="One per line, e.g. Sunday 10:00 AM")
    photo = models.ImageField(upload_to="branches/", blank=True)
    description = models.TextField(blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PublishedQuerySet.as_manager()

    class Meta:
        ordering = ["sort_order", "country", "city", "name"]
        verbose_name_plural = "branches"

    def __str__(self):
        return self.name


# ---------------------------------------------------------------- media and writing


class Sermon(SluggedModel):
    title = models.CharField(max_length=160)
    speaker = models.CharField(max_length=120, blank=True, help_text="e.g. Apostle Chrispen Mahovo")
    series = models.CharField(max_length=120, blank=True)
    topic = models.CharField(max_length=80, blank=True, help_text="e.g. Healing, Faith, Family")
    scripture = models.CharField(max_length=120, blank=True, help_text="e.g. Mark 5:25-34")
    preached_on = models.DateField(default=timezone.localdate)
    summary = models.CharField(max_length=300, blank=True)
    description = models.TextField(blank=True)
    youtube_url = models.URLField(blank=True, help_text="Link to the sermon on YouTube.")
    audio = models.FileField(upload_to="sermons/audio/", blank=True, help_text="Optional MP3.")
    audio_url = models.URLField(blank=True, help_text="Or a link to the audio elsewhere.")
    thumbnail = models.ImageField(upload_to="sermons/", blank=True,
                                  help_text="Optional. Without one, the YouTube picture is used.")
    is_featured = models.BooleanField(default=False, help_text="Show as the latest sermon on the home page.")
    is_published = models.BooleanField(default=True)
    publish_at = models.DateTimeField(default=timezone.now, help_text="It appears on the website from this time.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PublishedQuerySet.as_manager()

    class Meta:
        ordering = ["-preached_on", "-id"]

    def __str__(self):
        return self.title

    @property
    def video_id(self):
        return youtube_id(self.youtube_url)


class Post(SluggedModel):
    KINDS = [
        ("devotional", "Daily devotional"),
        ("prayer_points", "Prayer points"),
        ("announcement", "Announcement"),
        ("news", "Ministry news"),
        ("article", "Teaching"),
    ]

    title = models.CharField(max_length=160)
    kind = models.CharField(max_length=20, choices=KINDS, default="devotional")
    topic = models.CharField(max_length=80, blank=True, help_text="A category, e.g. Faith, Healing, Youth")
    summary = models.CharField(max_length=300, blank=True)
    scripture_text = models.TextField(blank=True, help_text="Bible verse to show at the top.")
    scripture_ref = models.CharField(max_length=80, blank=True, help_text="e.g. Psalm 23:1")
    body = models.TextField(blank=True, help_text="Blank lines start a new paragraph. Lines starting “- ” become a list.")
    image = models.ImageField(upload_to="posts/", blank=True)
    author = models.CharField(max_length=120, blank=True)
    is_featured = models.BooleanField(default=False)
    is_published = models.BooleanField(default=True)
    publish_at = models.DateTimeField(default=timezone.now, help_text="It appears on the website from this time.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PublishedQuerySet.as_manager()

    class Meta:
        ordering = ["-publish_at", "-id"]

    def __str__(self):
        return self.title


class Album(SluggedModel):
    title = models.CharField(max_length=140)
    category = models.CharField(max_length=60, blank=True, help_text="e.g. Crusades, Youth, Conferences")
    event = models.ForeignKey("church.Event", on_delete=models.SET_NULL, null=True, blank=True,
                              related_name="albums")
    happened_on = models.DateField(null=True, blank=True)
    description = models.TextField(blank=True)
    cover = models.ImageField(upload_to="gallery/", blank=True, help_text="Without one, the first photo is used.")
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = PublishedQuerySet.as_manager()

    class Meta:
        ordering = ["sort_order", "-happened_on", "-id"]

    def __str__(self):
        return self.title


class AlbumItem(models.Model):
    album = models.ForeignKey(Album, on_delete=models.CASCADE, related_name="items")
    image = models.ImageField(upload_to="gallery/", blank=True)
    video_url = models.URLField(blank=True, help_text="Or a YouTube link for a video.")
    caption = models.CharField(max_length=200, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.caption or f"Item {self.pk}"


# ---------------------------------------------------------------- from visitors


class Testimony(models.Model):
    STATUSES = [("pending", "Waiting for review"), ("approved", "Published"), ("rejected", "Not published")]

    name = models.CharField(max_length=120, blank=True)
    contact = models.CharField(max_length=120, blank=True, help_text="Private: only staff see this.")
    is_anonymous = models.BooleanField(default=False, help_text="Show as “A church member”.")
    title = models.CharField(max_length=140, blank=True)
    body = models.TextField(max_length=4000)
    video_url = models.URLField(blank=True, help_text="Optional YouTube link for a video testimony.")
    consent = models.BooleanField(default=False,
                                  help_text="The person agreed to their testimony being shown on the website.")
    status = models.CharField(max_length=10, choices=STATUSES, default="pending")
    is_featured = models.BooleanField(default=False, help_text="Show on the home page.")
    staff_notes = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-published_at", "-submitted_at"]
        verbose_name_plural = "testimonies"

    def __str__(self):
        return self.title or f"Testimony #{self.pk}"

    @classmethod
    def public(cls):
        """Approved by staff, with the person's consent. Never anything else."""
        return cls.objects.filter(status="approved", consent=True, published_at__lte=timezone.now())

    @property
    def display_name(self):
        if self.is_anonymous or not self.name.strip():
            return "A church member"
        words = self.name.split()
        return f"{words[0]} {words[-1][0]}." if len(words) > 1 else words[0]

    def save(self, *args, **kwargs):
        if self.status == "approved" and self.published_at is None:
            self.published_at = timezone.now()
        super().save(*args, **kwargs)


class Enquiry(models.Model):
    KINDS = [
        ("visit", "Planning a visit"),
        ("ministry", "Joining a ministry"),
        ("branch", "A branch"),
        ("general", "General enquiry"),
    ]
    STATUSES = [("new", "New"), ("contacted", "Contacted"), ("closed", "Closed")]

    kind = models.CharField(max_length=10, choices=KINDS, default="general")
    ministry = models.ForeignKey(Ministry, on_delete=models.SET_NULL, null=True, blank=True, related_name="enquiries")
    branch = models.ForeignKey(Branch, on_delete=models.SET_NULL, null=True, blank=True, related_name="enquiries")
    name = models.CharField(max_length=120)
    phone = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)
    visit_date = models.DateField(null=True, blank=True)
    message = models.TextField(max_length=3000, blank=True)
    status = models.CharField(max_length=10, choices=STATUSES, default="new")
    staff_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "enquiries"

    def __str__(self):
        return f"{self.get_kind_display()} #{self.pk}"
