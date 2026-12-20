from django.urls import re_path

from . import api

SLUG = r"(?P<slug>[-\w]+)"

# Mounted at /api/content/. Every route works with or without a trailing slash.
urlpatterns = [
    re_path(r"^site/?$", api.SiteContentView.as_view(), name="content-site"),
    re_path(r"^live/?$", api.LiveView.as_view(), name="content-live"),
    re_path(r"^leaders/?$", api.LeaderView.as_view(), name="content-leaders"),
    re_path(rf"^leaders/{SLUG}/?$", api.LeaderView.as_view(), name="content-leader"),
    re_path(r"^ministries/?$", api.MinistryView.as_view(), name="content-ministries"),
    re_path(rf"^ministries/{SLUG}/?$", api.MinistryView.as_view(), name="content-ministry"),
    re_path(r"^branches/?$", api.BranchView.as_view(), name="content-branches"),
    re_path(rf"^branches/{SLUG}/?$", api.BranchView.as_view(), name="content-branch"),
    re_path(r"^albums/?$", api.AlbumView.as_view(), name="content-albums"),
    re_path(rf"^albums/{SLUG}/?$", api.AlbumView.as_view(), name="content-album"),
    re_path(r"^sermons/?$", api.SermonList.as_view(), name="content-sermons"),
    re_path(r"^sermons/latest/?$", api.LatestSermon.as_view(), name="content-sermon-latest"),
    re_path(rf"^sermons/{SLUG}/?$", api.SermonDetail.as_view(), name="content-sermon"),
    re_path(r"^posts/?$", api.PostList.as_view(), name="content-posts"),
    re_path(rf"^posts/{SLUG}/?$", api.PostDetail.as_view(), name="content-post"),
    re_path(r"^testimonies/?$", api.TestimonyView.as_view(), name="content-testimonies"),
    re_path(r"^enquiries/?$", api.EnquiryCreate.as_view(), name="content-enquiries"),
]
