"""
Starting content:
- Draft profiles for the two leaders (names only, not published). Staff add a
  portrait and biography in the admin, then publish them.
- Draft privacy notice and terms, describing what this website actually does
  with people's information. The church should review them before relying on them.
Existing content is never overwritten.
"""

from django.db import migrations

PRIVACY = """This notice explains what information Heal The World Ministries International (Omega Family Church) collects through this website and how it is used. Please contact the church office if you have any questions.

Prayer requests and counselling requests: we keep your name, contact details and message so the pastors and prayer team can pray and, if you ask, follow up. Requests you mark as private are only seen by the pastors and the prayer team. Prayer requests are never published on the website.

Testimonies: a testimony you send is only published after a member of staff has read it, and only if you agreed to it being shown. You can choose to be shown anonymously. Your contact details are never published.

Enquiries (planning a visit, joining a ministry, contacting a branch): we use your details only to reply to you.

Gifts and store orders: we keep your name, contact details and what you gave or ordered. Payments are handled by PayPal and Paynow; the church never sees your card details or mobile money PIN.

Your cart is kept in your own browser. The website does not use advertising or tracking cookies. Staff who sign in to manage the website use a session cookie.

We keep information only as long as it is needed for the purpose above. To ask what we hold about you, or to have it corrected or deleted, contact the church office."""

TERMS = """These terms apply to using this website, giving online and buying from the church store.

Giving: gifts are voluntary offerings to the ministry. If you have made a mistake with a gift, contact the church office as soon as possible.

Store orders: prices are shown in the currency on the order. An order is confirmed when your payment goes through. Orders can be collected at the church or delivered where delivery is offered. If there is a problem with your order, contact the church office.

Content: sermons, articles, photos and videos on this website belong to the ministry unless stated otherwise. You are welcome to share links to them.

We may update these terms from time to time. The latest version is always on this page."""


def forwards(apps, schema_editor):
    SiteContent = apps.get_model("content", "SiteContent")
    Leader = apps.get_model("content", "Leader")
    content, _ = SiteContent.objects.get_or_create(pk=1)
    changed = []
    if not content.privacy_policy:
        content.privacy_policy, changed = PRIVACY, changed + ["privacy_policy"]
    if not content.terms:
        content.terms, changed = TERMS, changed + ["terms"]
    if changed:
        content.save(update_fields=changed)
    if not Leader.objects.exists():
        Leader.objects.create(name="Chrispen Mahovo", title="Apostle", slug="apostle-chrispen-mahovo", sort_order=1,
                              is_published=False)
        Leader.objects.create(name="Yvonne Mahovo", title="Prophetess", slug="prophetess-yvonne-mahovo",
                              sort_order=2, is_published=False)


class Migration(migrations.Migration):
    dependencies = [("content", "0001_initial")]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
