from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from cars.models import log_user_activity
from cars.services.car_loader import get_car_by_slug
from .services.llm_client import (
    generate_response,
    generate_used_car_advice,
    generate_car_comparison,
)
from .services.scoring import score_used_car, validate_used_car_input


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def garage_assistant(request):
    question = str(request.data.get("question", "")).strip()
    context_car_slug = str(request.data.get("context_car_slug", "")).strip()
    history = request.data.get("history", [])

    if not question:
        return Response(
            {"error": "Question is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        answer = generate_response(question, context_car_slug, history=history)
        log_user_activity(
            request.user,
            "ai_garage",
            f"Asked AI Garage: {question[:90]}",
            metadata_slug=context_car_slug,
        )
        return Response({"answer": answer}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def used_car_advisor(request):
    user_data = request.data

    validation_error = validate_used_car_input(user_data)
    if validation_error:
        return Response(
            {"error": validation_error},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        scoring_result = score_used_car(user_data)
        analysis, ai_fallback = generate_used_car_advice(user_data, scoring_result)

        vehicle_label = " ".join(
            part
            for part in [
                str(user_data.get("year") or "").strip(),
                str(user_data.get("brand") or "").strip(),
                str(user_data.get("model") or "").strip(),
            ]
            if part
        )
        log_user_activity(
            request.user,
            "used_advisor",
            f"Evaluated used car: {vehicle_label or 'Vehicle'} ({scoring_result['recommendation'].upper()})",
        )

        response_data = {
            **scoring_result,
            "analysis": analysis,
            "ai_fallback": ai_fallback,
        }

        return Response(response_data, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def compare_cars_ai(request):
    raw_slugs = request.data.get("car_slugs", [])
    focus = str(request.data.get("focus", "")).strip()

    if not isinstance(raw_slugs, list):
        return Response(
            {"error": "car_slugs must be a list of 2 or 3 slugs."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    cars = []
    seen = set()
    for slug in raw_slugs:
        cleaned = str(slug).strip()
        if not cleaned or cleaned in seen:
            continue
        car = get_car_by_slug(cleaned)
        if not car:
            return Response(
                {"error": f"Car '{cleaned}' not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        seen.add(cleaned)
        cars.append(car)

    if len(cars) < 2 or len(cars) > 3:
        return Response(
            {"error": "Select 2 or 3 distinct cars to compare."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        verdict, ai_fallback = generate_car_comparison(cars, focus=focus)
        title = " vs ".join(f"{c['company']} {c['car_name']}" for c in cars)
        log_user_activity(
            request.user,
            "ai_compare",
            f"AI comparison verdict: {title}",
            metadata_slug=",".join(c["slug"] for c in cars),
        )
        return Response(
            {
                "verdict": verdict,
                "ai_fallback": ai_fallback,
                "cars": [c["slug"] for c in cars],
            },
            status=status.HTTP_200_OK,
        )
    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
