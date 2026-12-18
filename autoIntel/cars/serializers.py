from rest_framework import serializers
from .models import Favorite, SavedComparison, UserActivity


class FavoriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Favorite
        fields = ["id", "user", "car_slug", "created_at"]
        read_only_fields = ["id", "user", "created_at"]


class SavedComparisonSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedComparison
        fields = ["id", "user", "title", "car_slugs", "created_at"]
        read_only_fields = ["id", "user", "created_at"]


class UserActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = UserActivity
        fields = ["id", "action_type", "title", "detail", "metadata_slug", "created_at"]
