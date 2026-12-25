from rest_framework import serializers

from .models import UserProfile


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = [
            "display_name",
            "date_of_birth",
            "preferred_language",
            "blood_group",
            "updated_at",
        ]
        read_only_fields = ["updated_at"]
