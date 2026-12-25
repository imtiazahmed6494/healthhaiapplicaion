from rest_framework import generics

from .models import UserProfile
from .serializers import UserProfileSerializer


class ProfileView(generics.RetrieveUpdateAPIView):
    """The signed-in user's profile, created the first time it is needed."""

    http_method_names = ["get", "patch", "head", "options"]
    serializer_class = UserProfileSerializer

    def get_object(self) -> UserProfile:
        return UserProfile.objects.get_or_create(user=self.request.user)[0]
