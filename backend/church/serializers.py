from django.conf import settings as django_settings
from rest_framework import serializers

from . import paynow, paypal

from .models import plausible_phone
from .models import (
    Event,
    GivingCategory,
    PrayerRequest,
    ServiceTime,
    SiteSettings,
    split_commas,
    split_lines,
)


class SiteSettingsSerializer(serializers.BaseSerializer):
    """Public church details, grouped the way the website uses them."""

    def to_representation(self, s: SiteSettings):
        return {
            "church_name": s.church_name,
            "short_name": s.short_name,
            "time_zone": django_settings.TIME_ZONE,
            # Numbers that can't be dialled (e.g. one with a digit too many) are left out
            "phones": [p for p in (s.phone_primary, s.phone_secondary) if plausible_phone(p)],
            "address": s.address,
            "maps_url": s.maps_url,
            "whatsapp": s.whatsapp_number,
            "email": s.email,
            "social": {"facebook": s.facebook_url, "youtube": s.youtube_url, "website": s.website_url},
            "giving": {
                "currency": s.currency,
                "preset_amounts": s.preset_amount_list,
                "ecocash": {
                    "merchant_name": s.ecocash_merchant_name,
                    "merchant_code": s.ecocash_merchant_code,
                    "steps": split_lines(s.ecocash_steps),
                },
                "bank": {
                    "account_name": s.bank_account_name,
                    "bank_name": s.bank_name,
                    "branch": s.bank_branch,
                    "account_number": s.bank_account_number,
                    "account_currency": s.bank_account_currency,
                    "swift": s.bank_swift,
                },
                "online_giving_url": s.online_giving_url,
                "paypal_client_id": django_settings.PAYPAL_CLIENT_ID if paypal.is_configured() else "",
                "paypal_mode": django_settings.PAYPAL_MODE,
                "mobile_money_enabled": paynow.is_configured(),
                "abroad": {
                    "recipient_name": s.abroad_recipient_name,
                    "recipient_phone": s.abroad_recipient_phone,
                    "country": s.abroad_country,
                    "services": split_commas(s.abroad_services),
                },
            },
            "store": {
                "delivery_enabled": s.store_delivery_enabled,
                "delivery_fee": f"{s.store_delivery_fee:.2f}",
                "delivery_note": s.store_delivery_note,
                "collect_note": s.store_collect_note,
            },
        }


class ServiceTimeSerializer(serializers.ModelSerializer):
    day_name = serializers.CharField(source="get_day_display")

    class Meta:
        model = ServiceTime
        fields = ["id", "day", "day_name", "start_time", "title", "description"]


class EventSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source="get_category_display")
    image_url = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    branch = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            "id",
            "slug",
            "title",
            "category",
            "category_label",
            "starts_at",
            "ends_at",
            "location",
            "summary",
            "description",
            "image_url",
            "registration_url",
            "maps_url",
            "show_countdown",
            "status",
            "branch",
            "is_featured",
        ]

    def get_image_url(self, obj):
        # A path on this site (/media/...), which the website serves through to the backend
        return obj.image.url if obj.image else None

    def get_status(self, obj):
        return obj.status_at()

    def get_branch(self, obj):
        b = obj.branch
        return {"slug": b.slug, "name": b.name} if b and b.is_published else None


class GivingCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = GivingCategory
        fields = ["key", "label", "description", "reference_code", "asks_purpose"]


class PrayerRequestCreateSerializer(serializers.ModelSerializer):
    # Hidden field that people never see. Bots fill it in; we reject those.
    website = serializers.CharField(required=False, allow_blank=True, write_only=True)
    message = serializers.CharField(max_length=5000, trim_whitespace=True)

    class Meta:
        model = PrayerRequest
        fields = ["id", "name", "contact", "kind", "message", "is_private", "website", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_website(self, value):
        if value:
            raise serializers.ValidationError("Leave this field empty.")
        return value

    def create(self, validated):
        validated.pop("website", None)
        return super().create(validated)
