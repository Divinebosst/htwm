"""
Is the church broadcasting right now?

1. Staff switch "Live now" on in the admin (with a time it switches itself off).
2. Optionally, with YOUTUBE_API_KEY on the server and the church's YouTube
   channel ID in the admin, YouTube is asked whether the channel is live. The
   answer is kept for LIVE_CHECK_MINUTES (15 by default) so the daily YouTube
   allowance (10,000 units; each check costs 100) is never used up.

The badge only shows when one of these says the church is live.
"""

import requests
from django.conf import settings
from django.core.cache import cache
from django.utils import timezone

from .models import SiteContent


def _youtube_live_video(channel_id):
    key = f"yt-live-{channel_id}"
    cached = cache.get(key)
    if cached is not None:
        return cached or None
    video = ""
    try:
        res = requests.get(
            "https://www.googleapis.com/youtube/v3/search",
            params={"part": "snippet", "channelId": channel_id, "eventType": "live", "type": "video",
                    "maxResults": 1, "key": settings.YOUTUBE_API_KEY},
            timeout=8,
        )
        if res.status_code == 200:
            items = res.json().get("items") or []
            if items:
                video = {"id": items[0]["id"]["videoId"], "title": items[0]["snippet"].get("title", "")}
    except (requests.RequestException, KeyError, ValueError):
        video = ""
    cache.set(key, video, settings.LIVE_CHECK_MINUTES * 60)
    return video or None


def live_status(content=None):
    c = content or SiteContent.load()
    now = timezone.now()
    if c.live_now and (c.live_until is None or c.live_until > now):
        return {"live": True, "url": c.live_url, "title": c.live_title or "Live service", "until": c.live_until}
    if settings.YOUTUBE_API_KEY and c.youtube_channel_id:
        video = _youtube_live_video(c.youtube_channel_id)
        if video:
            return {"live": True, "url": f"https://www.youtube.com/watch?v={video['id']}",
                    "title": video["title"] or "Live service", "until": None}
    return {"live": False, "url": "", "title": "", "until": None}
