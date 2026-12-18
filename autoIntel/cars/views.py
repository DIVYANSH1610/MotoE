# cars/views.py
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.http import JsonResponse
from django.views import View

from .services.car_loader import get_car_by_slug, get_all_cars, filter_and_sort_cars
from .services.wikipedia_service import get_wikipedia_summary_for_car
from .models import Favorite, SavedComparison, log_user_activity
from .serializers import FavoriteSerializer, SavedComparisonSerializer


def serialize_car_summary(car):
    return {
        "id": car["id"],
        "slug": car["slug"],
        "company": car["company"],
        "car_name": car["car_name"],
        "engine": car.get("engine"),
        "cc_battery_capacity": car.get("cc_battery_capacity"),
        "horsepower": car.get("horsepower"),
        "horsepower_num": car.get("horsepower_num"),
        "top_speed": car.get("top_speed"),
        "top_speed_num": car.get("top_speed_num"),
        "performance_0_100": car.get("performance_0_100"),
        "acceleration_num": car.get("acceleration_num"),
        "torque": car.get("torque"),
        "torque_num": car.get("torque_num"),
        "seats": car.get("seats"),
        "fuel_type": car.get("fuel_type"),
        "price": car.get("price"),
        "price_num": car.get("price_num"),
        "image": car.get("image"),
        "gallery": car.get("gallery", []),
    }


class CarListView(View):
    def get(self, request):
        cars = get_all_cars()

        search = request.GET.get("search", "")
        company = request.GET.get("company", "")
        fuel_type = request.GET.get("fuel_type", "")
        sort = request.GET.get("sort", "")

        if any([search, company, fuel_type, sort]):
            cars = filter_and_sort_cars(
                cars,
                search=search,
                company=company,
                fuel_type=fuel_type,
                sort=sort,
            )

        minimal_cars = [serialize_car_summary(car) for car in cars]
        return JsonResponse(minimal_cars, safe=False)


class CarDetailView(View):
    def get(self, request, slug):
        car = get_car_by_slug(slug)

        if not car:
            return JsonResponse({"error": "Car not found"}, status=404)

        wiki_details = get_wikipedia_summary_for_car(car)

        response = {
            **car,
            "wiki_details": wiki_details,
        }

        return JsonResponse(response, safe=False)


class ProtectedGarageView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            "message": f"Welcome {request.user.username}, this is your protected garage."
        })


class FavoriteListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        favorites = Favorite.objects.filter(user=request.user)
        serializer = FavoriteSerializer(favorites, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        car_slug = str(request.data.get("car_slug") or "").strip()

        if not car_slug:
            return Response(
                {"detail": "car_slug is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        car = get_car_by_slug(car_slug)
        if not car:
            return Response(
                {"detail": f"Car with slug '{car_slug}' not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        favorite, created = Favorite.objects.get_or_create(
            user=request.user,
            car_slug=car["slug"],
        )

        if created:
            log_user_activity(
                request.user,
                "favorite_add",
                f"Saved {car['company']} {car['car_name']} to favorites",
                metadata_slug=car["slug"],
            )
            serializer = FavoriteSerializer(favorite)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        return Response(
            {"detail": "Car already in favorites.", "car_slug": car["slug"]},
            status=status.HTTP_200_OK,
        )


class FavoriteDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, car_slug):
        try:
            favorite = Favorite.objects.get(user=request.user, car_slug=car_slug)
            car = get_car_by_slug(car_slug)
            label = f"{car['company']} {car['car_name']}" if car else car_slug
            favorite.delete()
            log_user_activity(
                request.user,
                "favorite_remove",
                f"Removed {label} from favorites",
                metadata_slug=car_slug,
            )
            return Response(
                {"detail": "Removed from favorites.", "car_slug": car_slug},
                status=status.HTTP_200_OK,
            )
        except Favorite.DoesNotExist:
            return Response(
                {"detail": "Favorite not found."},
                status=status.HTTP_404_NOT_FOUND,
            )


class FavoriteStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, car_slug):
        is_favorited = Favorite.objects.filter(
            user=request.user,
            car_slug=car_slug,
        ).exists()

        return Response(
            {
                "car_slug": car_slug,
                "is_favorited": is_favorited,
            },
            status=status.HTTP_200_OK,
        )


class SavedComparisonListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        comparisons = SavedComparison.objects.filter(user=request.user)
        serializer = SavedComparisonSerializer(comparisons, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        raw_slugs = request.data.get("car_slugs", [])
        if not isinstance(raw_slugs, list):
            return Response(
                {"detail": "car_slugs must be a list of 2 or 3 car slugs."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cleaned_slugs = []
        cars = []
        for slug in raw_slugs:
            s = str(slug).strip()
            if not s or s in cleaned_slugs:
                continue
            car = get_car_by_slug(s)
            if not car:
                return Response(
                    {"detail": f"Unknown car slug: {s}"},
                    status=status.HTTP_404_NOT_FOUND,
                )
            cleaned_slugs.append(car["slug"])
            cars.append(car)

        if len(cleaned_slugs) < 2 or len(cleaned_slugs) > 3:
            return Response(
                {"detail": "Select 2 or 3 distinct valid cars to compare."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        default_title = " vs ".join(f"{c['company']} {c['car_name']}" for c in cars)
        title = str(request.data.get("title") or default_title).strip()[:255]

        comparison = SavedComparison.objects.create(
            user=request.user,
            title=title,
            car_slugs=cleaned_slugs,
        )
        log_user_activity(
            request.user,
            "compare",
            f"Saved comparison: {title}",
            metadata_slug=",".join(cleaned_slugs),
        )
        serializer = SavedComparisonSerializer(comparison)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class SavedComparisonDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        try:
            comparison = SavedComparison.objects.get(user=request.user, pk=pk)
            comparison.delete()
            return Response(
                {"detail": "Comparison removed.", "id": pk},
                status=status.HTTP_200_OK,
            )
        except SavedComparison.DoesNotExist:
            return Response(
                {"detail": "Comparison not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
