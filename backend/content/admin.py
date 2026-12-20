from django.contrib import admin

from .models import Album, AlbumItem, Branch, Enquiry, FaqItem, Leader, Ministry, Post, Sermon, SiteContent, Testimony


class AlbumItemInline(admin.TabularInline):
    model = AlbumItem
    extra = 0


@admin.register(Album)
class AlbumAdmin(admin.ModelAdmin):
    list_display = ["title", "category", "happened_on", "is_published"]
    inlines = [AlbumItemInline]


@admin.register(Testimony)
class TestimonyAdmin(admin.ModelAdmin):
    list_display = ["__str__", "status", "consent", "is_featured", "submitted_at"]
    list_filter = ["status", "consent", "is_featured"]


@admin.register(Enquiry)
class EnquiryAdmin(admin.ModelAdmin):
    list_display = ["__str__", "kind", "status", "created_at"]
    list_filter = ["kind", "status"]


for model in (SiteContent, FaqItem, Leader, Ministry, Branch, Sermon, Post):
    admin.site.register(model)
