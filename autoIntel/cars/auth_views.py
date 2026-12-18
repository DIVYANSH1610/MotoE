from django.contrib.auth import authenticate, login, logout, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.views.decorators.csrf import ensure_csrf_cookie
from django.middleware.csrf import get_token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Favorite, SavedComparison, UserActivity, log_user_activity
from .serializers import SavedComparisonSerializer, UserActivitySerializer
from .services.car_loader import get_car_by_slug
from .views import serialize_car_summary

User = get_user_model()


@ensure_csrf_cookie
@api_view(["GET"])
@permission_classes([AllowAny])
def csrf(request):
    return Response(
        {
            "message": "CSRF cookie set",
            "csrfToken": get_token(request),
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def register_view(request):
    username = str(request.data.get("username", "")).strip()
    email = str(request.data.get("email", "")).strip().lower()
    password = str(request.data.get("password", "")).strip()
    confirm_password = str(request.data.get("confirm_password", "")).strip()

    if not username or not email or not password or not confirm_password:
        return Response(
            {"error": "All fields are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        validate_email(email)
    except ValidationError:
        return Response(
            {"error": "Please enter a valid email address."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if password != confirm_password:
        return Response(
            {"error": "Passwords do not match."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if User.objects.filter(username__iexact=username).exists():
        return Response(
            {"error": "Username already exists."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if User.objects.filter(email__iexact=email).exists():
        return Response(
            {"error": "Email already exists."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        validate_password(password)
    except ValidationError as exc:
        return Response(
            {"error": exc.messages[0] if exc.messages else "Weak password."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.create_user(
        username=username,
        email=email,
        password=password,
    )

    login(request, user)
    request.session.save()
    log_user_activity(user, "auth", "Created AutoIntel Garage account")

    return Response(
        {
            "message": "Account created successfully.",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            },
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    identifier = str(request.data.get("username", "")).strip()
    password = str(request.data.get("password", "")).strip()

    if not identifier or not password:
        return Response(
            {"error": "Username and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    username = identifier
    if "@" in identifier:
        matched = User.objects.filter(email__iexact=identifier).first()
        if matched:
            username = matched.username

    user = authenticate(request, username=username, password=password)

    if user is None:
        return Response(
            {"error": "Invalid username or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    login(request, user)
    request.session.save()
    log_user_activity(user, "auth", "Logged into AutoIntel Garage")

    return Response(
        {
            "message": "Login successful.",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            },
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    logout(request)
    return Response(
        {"message": "Logout successful."},
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def session_view(request):
    if request.user.is_authenticated:
        return Response(
            {
                "authenticated": True,
                "user": {
                    "id": request.user.id,
                    "username": request.user.username,
                    "email": request.user.email,
                },
            },
            status=status.HTTP_200_OK,
        )

    return Response(
        {"authenticated": False},
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_view(request):
    user = request.user

    favorites = Favorite.objects.filter(user=user)
    favorite_cars = []
    favorite_brands = set()

    for fav in favorites:
        car = get_car_by_slug(fav.car_slug)
        if car:
            favorite_cars.append(serialize_car_summary(car))
            if car.get("company"):
                favorite_brands.add(car["company"].upper())

    comparisons_qs = SavedComparison.objects.filter(user=user)
    ai_queries_count = UserActivity.objects.filter(
        user=user,
        action_type__in=["ai_garage", "used_advisor", "ai_compare"],
    ).count()

    activities = UserActivity.objects.filter(user=user)[:10]
    activity_items = UserActivitySerializer(activities, many=True).data
    recent_activity = (
        [item["title"] for item in activity_items]
        if activity_items
        else ["Signed in to AutoIntel Garage"]
    )

    return Response(
        {
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "date_joined": user.date_joined,
                "last_login": user.last_login,
            },
            "stats": {
                "saved_cars": len(favorite_cars),
                "favorite_brands": len(favorite_brands),
                "garage_items": len(favorite_cars),
                "comparisons": comparisons_qs.count(),
                "ai_queries": ai_queries_count,
            },
            "favorite_cars": favorite_cars[:6],
            "saved_comparisons": SavedComparisonSerializer(comparisons_qs[:5], many=True).data,
            "activity_feed": activity_items,
            "recent_activity": recent_activity,
        },
        status=status.HTTP_200_OK,
    )
