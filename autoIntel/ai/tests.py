from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from .services.rag import load_cars, find_relevant_cars
from .services.scoring import score_used_car, validate_used_car_input

User = get_user_model()


class AIServicesTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="ai_tester",
            email="ai_tester@example.com",
            password="StrongPassword123!",
        )

    def test_rag_keyword_retrieval_filters_stopwords(self):
        cars = load_cars()
        matches = find_relevant_cars("What is the top speed of Bugatti Chiron?", cars)
        self.assertTrue(len(matches) >= 1)
        self.assertEqual(matches[0]["slug"], "bugatti-chiron")

    def test_used_car_validation_and_scoring(self):
        err = validate_used_car_input({"brand": "", "model": ""})
        self.assertIsNotNone(err)

        bad_year = validate_used_car_input({"brand": "Honda", "model": "City", "year": 1950})
        self.assertIsNotNone(bad_year)

        good_payload = {
            "brand": "Honda",
            "model": "City",
            "year": 2022,
            "fuel_type": "petrol",
            "transmission": "cvt",
            "kilometers_driven": 22000,
            "owner_count": 1,
            "asking_price": 950000,
            "service_history": "Complete authorized dealer history",
            "accident_history": "none",
            "tyre_condition": "good",
            "insurance_status": "comprehensive",
        }
        self.assertIsNone(validate_used_car_input(good_payload))
        scored = score_used_car(good_payload)
        self.assertIn(scored["recommendation"], {"buy", "cautious-buy"})
        self.assertGreater(scored["overall_score"], 7.0)
        self.assertGreater(scored["fair_price_range"]["high"], 0)

    def test_ai_endpoints_require_authentication(self):
        res = self.client.post("/api/ai/garage/", {"question": "Tell me about SF90"}, format="json")
        self.assertIn(res.status_code, {401, 403})

    @patch("ai.views.generate_response", return_value="## Overview\nSF90 test response")
    def test_garage_assistant_endpoint(self, mock_gen):
        self.client.force_authenticate(user=self.user)
        res = self.client.post(
            "/api/ai/garage/",
            {
                "question": "What makes it special?",
                "context_car_slug": "ferrari-sf90-stradale",
                "history": [{"role": "user", "content": "Hello"}],
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertIn("SF90 test response", res.json()["answer"])
        mock_gen.assert_called_once()

    @patch("ai.views.generate_used_car_advice", return_value=("## Verdict\nBuy.", False))
    def test_used_car_advisor_endpoint(self, _mock_adv):
        self.client.force_authenticate(user=self.user)

        bad_res = self.client.post("/api/ai/used-car-advisor/", {}, format="json")
        self.assertEqual(bad_res.status_code, 400)

        res = self.client.post(
            "/api/ai/used-car-advisor/",
            {
                "brand": "Hyundai",
                "model": "Creta",
                "year": 2021,
                "kilometers_driven": 35000,
                "asking_price": 1100000,
                "accident_history": "none",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertIn("overall_score", body)
        self.assertIn("analysis", body)
        self.assertFalse(body["ai_fallback"])

    @patch("ai.views.generate_car_comparison", return_value=("## Head-to-Head Summary\nClose battle.", False))
    def test_compare_cars_ai_endpoint(self, _mock_cmp):
        self.client.force_authenticate(user=self.user)

        bad = self.client.post(
            "/api/ai/compare/",
            {"car_slugs": ["ferrari-sf90-stradale"]},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)

        ok = self.client.post(
            "/api/ai/compare/",
            {
                "car_slugs": ["ferrari-sf90-stradale", "bugatti-chiron"],
                "focus": "Track performance",
            },
            format="json",
        )
        self.assertEqual(ok.status_code, 200)
        self.assertIn("Close battle", ok.json()["verdict"])
