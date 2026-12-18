from django.urls import path
from .views import garage_assistant, used_car_advisor, compare_cars_ai

urlpatterns = [
    path("garage/", garage_assistant, name="garage-assistant"),
    path("used-car-advisor/", used_car_advisor, name="used-car-advisor"),
    path("compare/", compare_cars_ai, name="compare-cars-ai"),
]
