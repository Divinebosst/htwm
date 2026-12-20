"""Tests for church content: publishing rules, visitor submissions, staff editing, live badge, events."""

from datetime import timedelta
from io import BytesIO
from unittest import mock

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from accounts.roles import ADMIN, CARETAKER, PASTOR, SYSTEM_ADMIN
from accounts.tests import PASSWORD, make_staff
from audit.models import AuditLog
from church.models import Event, EventRedirect, SiteSettings, plausible_phone

from .models import Album, Branch, Enquiry, Leader, Ministry, Post, Sermon, SiteContent, Testimony, youtube_id


def picture(name="photo.jpg", size=(2400, 1600)):
    buf = BytesIO()
    Image.new("RGB", size, (2, 43, 141)).save(buf, "JPEG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/jpeg")


class PublishingTests(TestCase):
    def setUp(self):
        cache.clear()
        self.c = APIClient()

    def test_only_published_and_due_items_show(self):
        now = timezone.now()
        Sermon.objects.create(title="Faith That Heals", youtube_url="https://youtu.be/dQw4w9WgXcQ", speaker="Apostle")
        Sermon.objects.create(title="Hidden draft", is_published=False)
        Sermon.objects.create(title="Next Sunday", publish_at=now + timedelta(days=3))
        titles = [s["title"] for s in self.c.get("/api/content/sermons").json()["results"]]
        self.assertEqual(titles, ["Faith That Heals"])
        detail = self.c.get("/api/content/sermons/faith-that-heals").json()
        self.assertEqual(detail["video_id"], "dQw4w9WgXcQ")
        self.assertIn("i.ytimg.com", detail["thumbnail_url"])
        self.assertEqual(self.c.get("/api/content/sermons/next-sunday").status_code, 404)
        self.assertEqual(self.c.get("/api/content/sermons/latest").json()["title"], "Faith That Heals")

    def test_sermon_search_and_filters(self):
        Sermon.objects.create(title="Healing Is Bread", speaker="Apostle Chrispen Mahovo", series="Healing", topic="Healing")
        Sermon.objects.create(title="Prophetic Family", speaker="Prophetess Yvonne Mahovo", topic="Family")
        body = self.c.get("/api/content/sermons?speaker=Prophetess Yvonne Mahovo").json()
        self.assertEqual([s["title"] for s in body["results"]], ["Prophetic Family"])
        self.assertEqual(body["filters"]["topics"], ["Family", "Healing"])
        self.assertEqual(self.c.get("/api/content/sermons?q=bread").json()["count"], 1)

    def test_unpublished_leaders_ministries_branches_are_hidden(self):
        self.assertEqual(self.c.get("/api/content/leaders").json(), [])  # the starting drafts
        Ministry.objects.create(name="Youth Ministry", summary="Young people", is_published=True)
        Ministry.objects.create(name="Draft", summary="x")
        self.assertEqual([m["name"] for m in self.c.get("/api/content/ministries").json()], ["Youth Ministry"])
        Branch.objects.create(name="Omega Harare", country="Zimbabwe", city="Harare", is_published=True,
                              phone="0770772105160")
        found = self.c.get("/api/content/branches?q=harare").json()
        self.assertEqual(len(found), 1)
        self.assertEqual(found[0]["phone"], "")  # a number that can't be dialled is never shown
        self.assertEqual(self.c.get("/api/content/branches?q=london").json(), [])

    def test_posts_by_kind(self):
        Post.objects.create(title="Morning Light", kind="devotional", scripture_ref="Psalm 5:3")
        Post.objects.create(title="Crusade update", kind="news")
        body = self.c.get("/api/content/posts?kind=devotional").json()
        self.assertEqual([p["title"] for p in body["results"]], ["Morning Light"])
        self.assertEqual({k["value"] for k in body["kinds"]}, {"devotional", "news"})

    def test_site_content_hides_empty_sections(self):
        body = self.c.get("/api/content/site").json()
        self.assertEqual(body["about"]["history"], [])
        self.assertEqual(body["visit"]["parking"], [])
        self.assertTrue(body["legal"]["privacy"])  # draft privacy notice from the migration
        self.assertFalse(body["live"]["live"])


class VisitorSubmissionTests(TestCase):
    def setUp(self):
        cache.clear()
        self.c = APIClient()

    def test_testimony_waits_for_review_and_consent(self):
        sent = {"name": "Tendai Moyo", "body": "God healed my back after the crusade. I can walk again.",
                "consent": True}
        self.assertEqual(self.c.post("/api/content/testimonies", sent, format="json").status_code, 201)
        t = Testimony.objects.get()
        self.assertEqual((t.status, t.is_featured), ("pending", False))
        self.assertEqual(self.c.get("/api/content/testimonies").json()["results"], [])  # not until approved
        t.status = "approved"
        t.save()
        shown = self.c.get("/api/content/testimonies").json()["results"]
        self.assertEqual(shown[0]["name"], "Tendai M.")
        self.assertNotIn("contact", shown[0])

    def test_testimony_rules(self):
        short = self.c.post("/api/content/testimonies", {"name": "A", "body": "Thanks", "consent": True}, format="json")
        self.assertEqual(short.status_code, 400)
        nameless = {"body": "A long enough testimony about God's goodness.", "consent": True}
        self.assertEqual(self.c.post("/api/content/testimonies", nameless, format="json").status_code, 400)
        anon = {**nameless, "is_anonymous": True}
        self.assertEqual(self.c.post("/api/content/testimonies", anon, format="json").status_code, 201)
        bot = {**anon, "website": "spam.example"}
        self.assertEqual(self.c.post("/api/content/testimonies", bot, format="json").status_code, 400)
        Testimony.objects.update(status="approved", consent=False)
        self.assertEqual(self.c.get("/api/content/testimonies").json()["results"], [])  # never without consent

    def test_enquiry_needs_a_way_to_reply(self):
        m = Ministry.objects.create(name="Worship Ministry", summary="Singers", is_published=True)
        body = {"kind": "ministry", "ministry": m.slug, "name": "Rudo"}
        self.assertEqual(self.c.post("/api/content/enquiries", body, format="json").status_code, 400)
        ok = self.c.post("/api/content/enquiries", {**body, "phone": "0772 345 678"}, format="json")
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(Enquiry.objects.get().ministry, m)


class StaffContentTests(TestCase):
    def setUp(self):
        cache.clear()

    def client_for(self, role):
        make_staff(role, role)
        c = APIClient()
        c.login(username=role, password=PASSWORD)
        return c

    def test_who_can_edit_what(self):
        expected = {
            "/api/admin/content/site": {SYSTEM_ADMIN: 200, ADMIN: 200, PASTOR: 403, CARETAKER: 403},
            "/api/admin/content/sermons": {SYSTEM_ADMIN: 200, ADMIN: 200, PASTOR: 200, CARETAKER: 403},
            "/api/admin/content/testimonies": {SYSTEM_ADMIN: 200, ADMIN: 200, PASTOR: 200, CARETAKER: 403},
            "/api/admin/content/enquiries": {SYSTEM_ADMIN: 200, ADMIN: 200, PASTOR: 200, CARETAKER: 403},
            "/api/admin/content/albums": {SYSTEM_ADMIN: 200, ADMIN: 200, PASTOR: 200, CARETAKER: 200},
            "/api/admin/content/live": {SYSTEM_ADMIN: 200, ADMIN: 200, PASTOR: 200, CARETAKER: 200},
        }
        clients = {role: self.client_for(role) for role in (SYSTEM_ADMIN, ADMIN, PASTOR, CARETAKER)}
        for url, by_role in expected.items():
            for role, code in by_role.items():
                self.assertEqual(clients[role].get(url).status_code, code, f"{role} {url}")

    def test_add_ministry_with_picture(self):
        c = self.client_for(ADMIN)
        res = c.post("/api/admin/content/ministries", {"name": "Children's Ministry", "summary": "Sunday school",
                                                        "is_published": True}, format="json")
        self.assertEqual(res.status_code, 201, res.content)
        pk = res.json()["id"]
        up = c.post(f"/api/admin/content/ministries/{pk}/files", {"field": "image", "file": picture()},
                    format="multipart")
        self.assertEqual(up.status_code, 200, up.content)
        url = up.json()["image_url"]
        self.assertTrue(url.endswith(".webp"), url)  # resized and saved as WebP
        stored = Ministry.objects.get(pk=pk).image
        with Image.open(stored) as img:
            self.assertLessEqual(max(img.size), 1800)
        self.assertEqual(self.client_for(PASTOR).post(
            f"/api/admin/content/ministries/{pk}/files", {"field": "image", "file": picture()}, format="multipart"
        ).status_code, 403)
        self.assertTrue(AuditLog.objects.filter(object_type="ministry", action="create").exists())
        stored.delete(save=False)

    def test_testimony_needs_consent_to_publish(self):
        t = Testimony.objects.create(name="Farai", body="Healed of asthma", consent=False)
        c = self.client_for(PASTOR)
        res = c.patch(f"/api/admin/content/testimonies/{t.pk}", {"status": "approved"}, format="json")
        self.assertEqual(res.status_code, 400)
        res = c.patch(f"/api/admin/content/testimonies/{t.pk}", {"status": "approved", "consent": True}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertIsNotNone(Testimony.objects.get(pk=t.pk).published_at)
        log = str(AuditLog.objects.filter(object_type="testimony").values_list("changes", flat=True))
        self.assertNotIn("Farai", log)

    def test_enquiries_are_read_only_except_status(self):
        e = Enquiry.objects.create(kind="visit", name="Nyasha", phone="0774", message="Coming Sunday")
        c = self.client_for(ADMIN)
        res = c.patch(f"/api/admin/content/enquiries/{e.pk}", {"status": "contacted", "name": "changed"},
                      format="json")
        self.assertEqual(res.status_code, 200)
        e.refresh_from_db()
        self.assertEqual((e.status, e.name), ("contacted", "Nyasha"))
        self.assertEqual(c.post("/api/admin/content/enquiries", {"name": "x"}, format="json").status_code, 405)

    def test_live_badge_switches_off_by_itself(self):
        c = self.client_for(CARETAKER)
        res = c.patch("/api/admin/content/live", {"live_now": True, "live_url": "https://youtu.be/dQw4w9WgXcQ"},
                      format="json")
        self.assertTrue(res.json()["status"]["live"])
        self.assertIsNotNone(res.json()["live_until"])  # three hours unless staff set a time
        SiteContent.objects.update(live_until=timezone.now() - timedelta(minutes=1))
        self.assertFalse(APIClient().get("/api/content/live").json()["live"])
        # Going live again after the old end time passed (never switched off) starts a fresh three hours
        res = c.patch("/api/admin/content/live", {"live_now": True}, format="json")
        self.assertTrue(res.json()["status"]["live"])
        # Saving other changes while live keeps the end time
        res = c.patch("/api/admin/content/live", {"live_title": "Sunday Service"}, format="json")
        self.assertTrue(res.json()["status"]["live"])
        # Switching off clears it
        res = c.patch("/api/admin/content/live", {"live_now": False}, format="json")
        self.assertEqual((res.json()["status"]["live"], res.json()["live_until"]), (False, None))

    @override_settings(YOUTUBE_API_KEY="key")
    def test_live_badge_from_youtube(self):
        SiteContent.objects.update(youtube_channel_id="UC" + "a" * 22)
        reply = mock.Mock(status_code=200, json=lambda: {"items": [{"id": {"videoId": "dQw4w9WgXcQ"},
                                                                     "snippet": {"title": "Sunday Service"}}]})
        with mock.patch("content.live.requests.get", return_value=reply) as get:
            first = APIClient().get("/api/content/live").json()
            APIClient().get("/api/content/live")
        self.assertEqual((first["live"], first["title"]), (True, "Sunday Service"))
        self.assertEqual(get.call_count, 1)  # answer kept, so YouTube is asked once

    def test_album_bulk_photos(self):
        album = Album.objects.create(title="Crusade 2026", is_published=True)
        c = self.client_for(CARETAKER)
        res = c.post(f"/api/admin/content/albums/{album.pk}/photos",
                     {"files": [picture("a.jpg", (400, 300)), picture("b.png", (300, 400))]}, format="multipart")
        self.assertEqual(res.json()["added"], 2)
        body = APIClient().get(f"/api/content/albums/{album.slug}").json()
        self.assertEqual(len(body["items"]), 2)
        for item in album.items.all():
            item.image.delete(save=False)


class EventImprovementTests(TestCase):
    def test_started_event_without_end_is_happening_now(self):
        now = timezone.now()
        e = Event.objects.create(title="Prayer Night", starts_at=now - timedelta(hours=1), summary="x")
        self.assertIn(e, Event.objects.upcoming())
        body = APIClient().get(f"/api/events/{e.slug}").json()
        self.assertEqual(body["status"], "ongoing")
        Event.objects.filter(pk=e.pk).update(starts_at=now - timedelta(hours=5))
        self.assertIn(e, Event.objects.past())

    def test_old_sample_address_still_works(self):
        e = Event.objects.create(title="Crusade", slug="healing-crusade", starts_at=timezone.now() + timedelta(days=9),
                                 summary="x")
        EventRedirect.objects.create(old_slug="sample-healing-crusade", event=e)
        body = APIClient().get("/api/events/sample-healing-crusade").json()
        self.assertEqual(body["slug"], "healing-crusade")

    def test_sample_events_load_and_clear_with_clean_addresses(self):
        call_command("load_sample_content", verbosity=0)
        self.assertFalse(Event.objects.filter(slug__startswith="sample-").exists())
        Event.objects.filter(slug="youth-revival-night").update(summary="Our real youth night")  # kept by --clear
        call_command("load_sample_content", clear=True, verbosity=0)
        self.assertEqual(list(Event.objects.values_list("slug", flat=True)), ["youth-revival-night"])

    def test_phone_numbers(self):
        self.assertTrue(plausible_phone("0775 856 800"))
        self.assertTrue(plausible_phone("+263 77 585 6800"))
        self.assertFalse(plausible_phone("0770772105160"))
        s = SiteSettings.load()
        s.phone_secondary = "0770772105160"
        s.save()
        self.assertEqual(APIClient().get("/api/settings").json()["phones"], ["0775 856 800"])
        make_staff("sys", SYSTEM_ADMIN)
        c = APIClient()
        c.login(username="sys", password=PASSWORD)
        self.assertEqual(c.patch("/api/admin/settings", {"phone_secondary": "0770772105160"}, format="json")
                         .status_code, 400)

    def test_youtube_links(self):
        for url in ("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10", "https://youtu.be/dQw4w9WgXcQ",
                    "https://www.youtube.com/live/dQw4w9WgXcQ", "https://www.youtube.com/shorts/dQw4w9WgXcQ"):
            self.assertEqual(youtube_id(url), "dQw4w9WgXcQ")
        self.assertEqual(youtube_id("https://example.com"), "")
        self.assertEqual(Leader.objects.count(), 2)  # the two draft leader profiles


class EventCalendarFileTests(TestCase):
    def test_ics_download(self):
        e = Event.objects.create(title="Crusade, Night 1", starts_at=timezone.now() + timedelta(days=5), summary="Come",
                                 location="Omega Family Church")
        res = APIClient().get(f"/api/events/{e.slug}/ics")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res["Content-Type"], "text/calendar; charset=utf-8")
        body = res.content.decode()
        self.assertIn("SUMMARY:Crusade\\, Night 1", body)
        self.assertIn("BEGIN:VEVENT", body)
        self.assertEqual(APIClient().get("/api/events/nope/ics").status_code, 404)
