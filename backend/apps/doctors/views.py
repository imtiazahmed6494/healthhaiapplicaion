from django.db.models import QuerySet
from rest_framework import generics
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Doctor, Specialty
from .serializers import DoctorFilterSerializer, DoctorSerializer, SpecialtySerializer
from .services import search_doctors


class DoctorListView(generics.ListAPIView):
    serializer_class = DoctorSerializer

    def get_queryset(self) -> QuerySet[Doctor]:
        filters = DoctorFilterSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        return search_doctors(**filters.validated_data)


class DoctorDetailView(generics.RetrieveAPIView):
    queryset = Doctor.objects.select_related("specialty")
    serializer_class = DoctorSerializer


class SpecialtyListView(generics.ListAPIView):
    """All specialties. A short list used to fill a menu, so it is not paginated."""

    queryset = Specialty.objects.all()
    serializer_class = SpecialtySerializer
    pagination_class = None


class CityListView(APIView):
    """Every city that has a doctor in the directory."""

    def get(self, request: Request) -> Response:
        cities = Doctor.objects.order_by("city").values_list("city", flat=True).distinct()
        return Response(list(cities))
