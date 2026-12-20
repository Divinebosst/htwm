"""
Events added by `load_sample_content` had web addresses starting "sample-".
Give them clean addresses and keep the old ones working (they redirect).
Nothing is deleted; only the address changes.
"""

from django.db import migrations


def rename(apps, schema_editor):
    Event = apps.get_model("church", "Event")
    EventRedirect = apps.get_model("church", "EventRedirect")
    for event in Event.objects.filter(slug__startswith="sample-"):
        base = event.slug[len("sample-"):] or "event"
        slug, n = base, 2
        while Event.objects.filter(slug=slug).exclude(pk=event.pk).exists():
            slug = f"{base}-{n}"
            n += 1
        EventRedirect.objects.get_or_create(old_slug=event.slug, defaults={"event": event})
        event.slug = slug
        event.save(update_fields=["slug"])


class Migration(migrations.Migration):
    dependencies = [("church", "0006_event_details_and_address")]
    operations = [migrations.RunPython(rename, migrations.RunPython.noop)]
