from django.urls import path

from . import views

urlpatterns = [
    path("doctors/", views.DoctorListView.as_view(), name="doctor-list"),
    path("doctors/cities/", views.CityListView.as_view(), name="doctor-cities"),
    path("doctors/<uuid:pk>/", views.DoctorDetailView.as_view(), name="doctor-detail"),
    path("specialties/", views.SpecialtyListView.as_view(), name="specialty-list"),
]
