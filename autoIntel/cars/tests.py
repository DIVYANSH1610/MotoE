from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Favorite, SavedComparison, UserActivity
from .services.car_loader import get_all_cars, get_car_by_slug, filter_and_sort_cars

User = get_user_model()


class CarCatalogTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_car_loader_normalizes_fuel_and_numeric_telemetry(self):
        cars = get_all_cars()
        self.assertEqual(len(cars), 30)
        sf90 = get_car_by_slug("ferrari-sf90-stradale")
        self.assertIsNotNone(sf90)
        self.assertEqual(sf90["fuel_type"], "Plug-in Hybrid")
        self.assertEqual(sf90["horsepower_num"], 963.0)
        self.assertEqual(sf90["top_speed_num"], 340.0)
        self.assertEqual(sf90["acceleration_num"], 2.5)

    def test_car_list_endpoint_and_filtering(self):
        res = self.client.get("/api/cars/")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 30)

        filtered = self.client.get("/api/cars/?company=FERRARI&sort=hp_desc")
        self.assertEqual(filtered.status_code, 200)
        ferraris = filtered.json()
        self.assertTrue(len(ferraris) >= 1)
        self.assertTrue(all(c["company"] == "FERRARI" for c in ferraris))

    @patch("cars.views.get_wikipedia_summary_for_car")
    def test_car_detail_endpoint(self, mock_wiki):
        mock_wiki.return_value = {"title": "Ferrari SF90 Stradale", "fetched": False, "sections": {}}
        res = self.client.get("/api/cars/ferrari-sf90-stradale/")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["slug"], "ferrari-sf90-stradale")
        self.assertIn("wiki_details", body)

        not_found = self.client.get("/api/cars/non-existent-car/")
        self.assertEqual(not_found.status_code, 404)

    def test_filter_and_sort_cars_helper(self):
        cars = get_all_cars()
        sorted_hp = filter_and_sort_cars(cars, sort="hp_desc")
        self.assertGreaterEqual(
            sorted_hp[0]["horsepower_num"],
            sorted_hp[-1]["horsepower_num"],
        )


class AuthFavoritesAndComparisonsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.password = "StrongPass123!"
        self.user = User.objects.create_user(
            username="racer1",
            email="racer1@example.com",
            password=self.password,
        )

    def test_register_and_login_by_email_or_username(self):
        reg = self.client.post(
            "/api/cars/auth/register/",
            {
                "username": "driver2",
                "email": "driver2@example.com",
                "password": "AnotherStrongPassword9!",
                "confirm_password": "AnotherStrongPassword9!",
            },
            format="json",
        )
        self.assertEqual(reg.status_code, 201)

        self.client.post("/api/cars/auth/logout/")
        login_email = self.client.post(
            "/api/cars/auth/login/",
            {"username": "racer1@example.com", "password": self.password},
            format="json",
        )
        self.assertEqual(login_email.status_code, 200)
        self.assertEqual(login_email.json()["user"]["username"], "racer1")

    def test_favorites_validation_and_dashboard_real_stats(self):
        self.client.force_authenticate(user=self.user)

        bad_fav = self.client.post(
            "/api/cars/favorites/",
            {"car_slug": "does-not-exist"},
            format="json",
        )
        self.assertEqual(bad_fav.status_code, 404)

        ok_fav = self.client.post(
            "/api/cars/favorites/",
            {"car_slug": "ferrari-sf90-stradale"},
            format="json",
        )
        self.assertEqual(ok_fav.status_code, 201)
        self.assertEqual(Favorite.objects.filter(user=self.user).count(), 1)

        cmp_res = self.client.post(
            "/api/cars/comparisons/",
            {"car_slugs": ["ferrari-sf90-stradale", "bugatti-chiron"]},
            format="json",
        )
        self.assertEqual(cmp_res.status_code, 201)
        self.assertEqual(SavedComparison.objects.filter(user=self.user).count(), 1)

        dash = self.client.get("/api/cars/auth/dashboard/")
        self.assertEqual(dash.status_code, 200)
        dash_data = dash.json()
        self.assertEqual(dash_data["stats"]["saved_cars"], 1)
        self.assertEqual(dash_data["stats"]["favorite_brands"], 1)
        self.assertEqual(dash_data["stats"]["comparisons"], 1)
        self.assertEqual(len(dash_data["favorite_cars"]), 1)
        self.assertTrue(UserActivity.objects.filter(user=self.user).exists())
