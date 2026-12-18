from django.contrib import admin
from .models import Favorite, SavedComparison, UserActivity


@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "car_slug", "created_at")
    search_fields = ("user__username", "car_slug")
    list_filter = ("created_at",)


@admin.register(SavedComparison)
class SavedComparisonAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "title", "car_slugs", "created_at")
    search_fields = ("user__username", "title")


@admin.register(UserActivity)
class UserActivityAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "action_type", "title", "created_at")
    list_filter = ("action_type", "created_at")
    search_fields = ("user__username", "title", "metadata_slug")
