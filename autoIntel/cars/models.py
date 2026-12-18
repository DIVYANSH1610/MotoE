from django.conf import settings
from django.db import models


class Favorite(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="favorites",
    )
    car_slug = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "car_slug")
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} -> {self.car_slug}"


class SavedComparison(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_comparisons",
    )
    title = models.CharField(max_length=255, blank=True)
    car_slugs = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username}: {', '.join(self.car_slugs)}"


class UserActivity(models.Model):
    ACTION_CHOICES = [
        ("auth", "Authentication"),
        ("favorite_add", "Added Favorite"),
        ("favorite_remove", "Removed Favorite"),
        ("compare", "Saved Comparison"),
        ("ai_garage", "AI Garage Query"),
        ("ai_compare", "AI Comparison Verdict"),
        ("used_advisor", "Used Car Advisor"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="activities",
    )
    action_type = models.CharField(max_length=32, choices=ACTION_CHOICES)
    title = models.CharField(max_length=255)
    detail = models.TextField(blank=True)
    metadata_slug = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} [{self.action_type}] {self.title}"


def log_user_activity(user, action_type, title, detail="", metadata_slug=""):
    if not user or not user.is_authenticated:
        return None
    return UserActivity.objects.create(
        user=user,
        action_type=action_type,
        title=title[:255],
        detail=detail[:500],
        metadata_slug=metadata_slug[:255],
    )
