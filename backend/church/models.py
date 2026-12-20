import uuid
from datetime import timedelta
from decimal import Decimal

from django.core.validators import MinValueValidator, RegexValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone
from django.utils.text import slugify


def split_lines(text):
    return [line.strip() for line in (text or "").splitlines() if line.strip()]


def split_commas(text):
    return [item.strip() for item in (text or "").split(",") if item.strip()]


def plausible_phone(number):
    """
    True for numbers that can actually be dialled: a Zimbabwe number written
    locally (0 + 9 digits) or any international number (8-15 digits with the
    country code). "0770772105160" (13 digits starting with 0) is not.
    """
    digits = "".join(ch for ch in (number or "") if ch.isdigit())
    if not digits:
        return False
    if (number or "").strip().startswith("+") or not digits.startswith("0"):
        return 8 <= len(digits) <= 15
    return len(digits) == 10


class SiteSettings(models.Model):
    """One row only. Contact and payment details shown on the website."""

    church_name = models.CharField(max_length=120, default="Heal The World Ministries International")
    short_name = models.CharField(max_length=80, default="Heal The World Ministries")
    phone_primary = models.CharField(max_length=40, default="0775 856 800")
    phone_secondary = models.CharField(max_length=40, blank=True, default="0770772105160")
    whatsapp_number = models.CharField(
        max_length=20,
        default="263775856800",
        validators=[RegexValidator(r"^\d{8,15}$", "Digits only, with country code, e.g. 263775856800")],
        help_text="Used for proof of payment and prayer requests. Digits only, with country code (263 = Zimbabwe).",
    )
    email = models.EmailField(blank=True)
    facebook_url = models.URLField(blank=True, default="https://www.facebook.com/apostlemahovoperth")
    youtube_url = models.URLField(
        blank=True, default="https://www.youtube.com/results?search_query=Apostle+Chrispen+Mahovo"
    )
    website_url = models.URLField(blank=True, default="https://www.healtheworldministries.com")
    address = models.TextField(max_length=300, blank=True,
                               help_text="The church's street address, shown in the footer and on Plan your visit.")
    maps_url = models.URLField(max_length=500, blank=True,
                               help_text="Google Maps link to the church (Share → Copy link in Google Maps).")

    # Giving
    currency = models.CharField(max_length=3, default="USD", help_text="ISO code, e.g. USD, ZAR, AUD, GBP.")
    preset_amounts = models.CharField(
        max_length=120, default="10,20,50,100,200,500", help_text="Quick-pick amounts, separated by commas."
    )
    ecocash_merchant_name = models.CharField(max_length=80, blank=True, default="Heal The World Ministries")
    ecocash_merchant_code = models.CharField(max_length=40, blank=True)
    ecocash_steps = models.TextField(
        blank=True,
        default=(
            "Dial *151# from your EcoCash line.\n"
            "Choose Make Payment, then Pay Merchant.\n"
            "Enter the merchant code and the amount.\n"
            "Enter your PIN and confirm. Keep the confirmation SMS."
        ),
        help_text="One step per line.",
    )
    bank_account_name = models.CharField(max_length=120, blank=True, default="Heal The World Ministries International")
    bank_name = models.CharField(max_length=80, blank=True)
    bank_branch = models.CharField(max_length=80, blank=True)
    bank_account_number = models.CharField(max_length=40, blank=True)
    bank_account_currency = models.CharField(max_length=10, blank=True, default="USD")
    bank_swift = models.CharField("SWIFT code", max_length=20, blank=True)
    online_giving_url = models.URLField(
        blank=True, help_text="PayPal Donate, Paynow, Stripe Payment Link, etc. Leave empty to show 'Coming soon'."
    )
    abroad_recipient_name = models.CharField(
        max_length=120, blank=True, help_text="Full name exactly as on the ID of the person who collects."
    )
    abroad_recipient_phone = models.CharField(max_length=40, blank=True)
    abroad_country = models.CharField(max_length=60, blank=True, default="Zimbabwe")
    abroad_services = models.CharField(max_length=200, blank=True, default="Mukuru, WorldRemit, Western Union")

    # Store
    store_delivery_enabled = models.BooleanField(default=True, help_text="Offer delivery as well as collection.")
    store_delivery_fee = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("5.00"),
                                             validators=[MinValueValidator(Decimal("0"))])
    store_delivery_note = models.CharField(max_length=200, blank=True,
                                           default="Delivered in Harare within 3 working days.")
    store_collect_note = models.CharField(max_length=200, blank=True,
                                          default="Collect from the church office after any service. "
                                          "Bring your order number.")

    class Meta:
        verbose_name = "Church settings"
        verbose_name_plural = "Church settings"

    def __str__(self):
        return "Church settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    @property
    def preset_amount_list(self):
        values = []
        for item in split_commas(self.preset_amounts):
            try:
                values.append(int(Decimal(item)))
            except Exception:
                continue
        return values


class ServiceTime(models.Model):
    DAYS = [
        (0, "Monday"),
        (1, "Tuesday"),
        (2, "Wednesday"),
        (3, "Thursday"),
        (4, "Friday"),
        (5, "Saturday"),
        (6, "Sunday"),
    ]

    day = models.PositiveSmallIntegerField(choices=DAYS)
    start_time = models.TimeField()
    title = models.CharField(max_length=80)
    description = models.CharField(max_length=200, blank=True)
    order = models.PositiveSmallIntegerField(default=0, help_text="Lower numbers show first.")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "day", "start_time"]

    def __str__(self):
        return f"{self.get_day_display()} {self.start_time:%H:%M} · {self.title}"


class EventQuerySet(models.QuerySet):
    def published(self):
        return self.filter(is_published=True)

    # An event with no end time is treated as lasting this long, so it shows as
    # "happening now" after it starts instead of disappearing straight away.
    ASSUMED_LENGTH = timedelta(hours=3)

    def upcoming(self, now=None):
        """Not finished yet: still to come or happening now."""
        now = now or timezone.now()
        return self.filter(
            Q(ends_at__gte=now) | Q(ends_at__isnull=True, starts_at__gte=now - self.ASSUMED_LENGTH)
        ).order_by("starts_at")

    def past(self, now=None):
        now = now or timezone.now()
        return self.filter(
            Q(ends_at__lt=now) | Q(ends_at__isnull=True, starts_at__lt=now - self.ASSUMED_LENGTH)
        ).order_by("-starts_at")


class Event(models.Model):
    CATEGORIES = [
        ("service", "Special service"),
        ("crusade", "Crusade"),
        ("conference", "Conference"),
        ("prayer", "Prayer & fasting"),
        ("youth", "Youth"),
        ("women", "Women"),
        ("men", "Men"),
        ("outreach", "Outreach"),
        ("other", "Other"),
    ]

    title = models.CharField(max_length=140)
    slug = models.SlugField(max_length=160, unique=True, blank=True)
    category = models.CharField(max_length=20, choices=CATEGORIES, default="service")
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField(null=True, blank=True, help_text="Leave empty for a single session.")
    location = models.CharField(max_length=160, blank=True, help_text="e.g. Omega Family Church main hall")
    summary = models.CharField(max_length=240, help_text="One or two sentences shown on the event card.")
    description = models.TextField(blank=True, help_text="Full details. Blank lines start a new paragraph.")
    image = models.ImageField(upload_to="events/", blank=True)
    registration_url = models.URLField(blank=True, help_text="Optional link to register or RSVP.")
    maps_url = models.URLField(max_length=500, blank=True,
                               help_text="Google Maps link for directions. Leave empty to search for the location.")
    branch = models.ForeignKey("content.Branch", on_delete=models.SET_NULL, null=True, blank=True,
                               related_name="events", help_text="Only for events held at one of the branches.")
    show_countdown = models.BooleanField(default=False, help_text="Show a countdown on the event's page.")
    is_featured = models.BooleanField(default=False, help_text="Show this event first on the home page.")
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = EventQuerySet.as_manager()

    class Meta:
        ordering = ["starts_at"]

    def __str__(self):
        return f"{self.title} ({timezone.localtime(self.starts_at):%d %b %Y})"

    def status_at(self, now=None):
        """"upcoming", "ongoing" (started, not finished) or "past"."""
        now = now or timezone.now()
        end = self.ends_at or (self.starts_at + EventQuerySet.ASSUMED_LENGTH)
        if now < self.starts_at:
            return "upcoming"
        return "ongoing" if now <= end else "past"

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(f"{self.title}-{timezone.localtime(self.starts_at):%Y-%m-%d}")[:150] or "event"
            slug, n = base, 2
            while Event.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{n}"
                n += 1
            self.slug = slug
        super().save(*args, **kwargs)


class EventRedirect(models.Model):
    """An event's old web address, kept so links people shared still work."""

    old_slug = models.SlugField(max_length=160, unique=True)
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="redirects")

    def __str__(self):
        return f"/events/{self.old_slug} → {self.event.slug}"


class GivingCategory(models.Model):
    key = models.SlugField(max_length=30, unique=True, help_text="Used in links, e.g. give?type=tithe")
    label = models.CharField(max_length=60)
    description = models.CharField(max_length=120, blank=True)
    reference_code = models.CharField(
        max_length=10,
        validators=[RegexValidator(r"^[A-Z]{2,10}$", "2–10 capital letters, e.g. TITHE")],
        help_text="Start of the payment reference, e.g. TITHE → TITHE-MOYO",
    )
    asks_purpose = models.BooleanField(default=False, help_text="Ask the giver what the gift is for.")
    order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "label"]
        verbose_name_plural = "giving categories"

    def __str__(self):
        return self.label


def build_reference(code, name="", anonymous=False):
    """TITHE + 'Tendai Moyo' -> TITHE-MOYO. The frontend uses the same rule."""
    if anonymous or not name.strip():
        return code
    surname = "".join(ch for ch in name.split()[-1].upper() if "A" <= ch <= "Z")[:12]
    return f"{code}-{surname}" if surname else code


class Gift(models.Model):
    METHODS = [
        ("paypal", "PayPal or card"),
        ("mobile", "Mobile money"),
        # Older, manually confirmed methods (kept for gifts recorded before online payments)
        ("ecocash", "EcoCash"),
        ("bank", "Bank transfer"),
        ("card", "Card / PayPal"),
        ("abroad", "From abroad"),
    ]
    PROVIDERS = [
        ("ecocash", "EcoCash"),
        ("innbucks", "InnBucks"),
        ("omari", "O'mari"),
        ("onemoney", "OneMoney"),
    ]
    STATUSES = [
        ("pending", "Waiting for payment"),
        ("received", "Received"),
        ("failed", "Failed or cancelled"),
        ("not_found", "Not found"),
    ]

    public_id = models.UUIDField(default=uuid.uuid4, unique=True, editable=False,
                                 help_text="Private link to this payment's status for the giver's browser.")
    category = models.ForeignKey(GivingCategory, on_delete=models.PROTECT, related_name="gifts")
    purpose = models.CharField(max_length=140, blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal("0.01"))])
    currency = models.CharField(max_length=3)
    method = models.CharField(max_length=10, choices=METHODS)
    provider = models.CharField(max_length=10, choices=PROVIDERS, blank=True, help_text="Mobile money wallet.")
    payer_phone = models.CharField(max_length=20, blank=True, help_text="Mobile money number that paid.")
    reference = models.CharField(max_length=40, db_index=True)
    giver_name = models.CharField(max_length=120, blank=True)
    giver_contact = models.CharField(max_length=120, blank=True)
    anonymous = models.BooleanField(default=False)
    status = models.CharField(max_length=10, choices=STATUSES, default="pending")
    # Payment provider details
    provider_order_id = models.CharField(max_length=64, blank=True, db_index=True,
                                         help_text="PayPal order ID, or the reference sent to Paynow.")
    provider_reference = models.CharField(max_length=64, blank=True,
                                          help_text="PayPal capture ID or Paynow reference for the payment.")
    provider_status = models.CharField(max_length=40, blank=True, help_text="Last status reported by the provider.")
    poll_url = models.URLField(max_length=300, blank=True)
    otp_url = models.URLField(max_length=300, blank=True)
    staff_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"#{self.pk} {self.reference} {self.currency} {self.amount}"

    @property
    def payment_label(self):
        if self.method == "mobile" and self.provider:
            return f"Mobile money · {self.get_provider_display()}"
        return self.get_method_display()

    # ---- online payment steps (see church/online_payments.py)

    @property
    def payment_amount(self):
        return self.amount

    @property
    def payment_reference(self):
        """Unique per payment, e.g. TITHE-MOYO-12."""
        return f"{self.reference}-{self.pk}"

    @property
    def is_paid(self):
        return self.status == "received"

    @property
    def payment_state(self):
        return {"received": "paid", "pending": "pending"}.get(self.status, "failed")

    def payment_received(self, provider_reference="", provider_status=""):
        self.status = "received"
        self.confirmed_at = timezone.now()
        if provider_reference:
            self.provider_reference = provider_reference[:64]
        if provider_status:
            self.provider_status = provider_status[:40]
        self.save()

    def payment_update(self, state, provider_status=""):
        """state is "pending" or "failed". Saves only when something changed."""
        if self.is_paid:
            return
        provider_status = provider_status[:40]
        if self.status != state or self.provider_status != provider_status:
            self.status, self.provider_status = state, provider_status
            self.save()


class PrayerRequest(models.Model):
    KINDS = [
        ("prayer", "Prayer request"),
        ("testimony", "Testimony"),
        ("counselling", "Request for counselling"),
    ]
    STATUSES = [
        ("new", "New"),
        ("prayed", "Prayed for"),
        ("followed_up", "Followed up"),
    ]

    name = models.CharField(max_length=120, blank=True)
    contact = models.CharField(max_length=120, blank=True)
    kind = models.CharField(max_length=20, choices=KINDS, default="prayer")
    message = models.TextField(max_length=5000)
    is_private = models.BooleanField(default=True, help_text="Only pastors and the prayer team should read it.")
    status = models.CharField(max_length=12, choices=STATUSES, default="new")
    staff_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_kind_display()} from {self.name or 'anonymous'}"
