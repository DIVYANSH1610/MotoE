import re
from cars.services.car_loader import get_all_cars, get_car_by_slug as loader_get_car_by_slug

STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "in", "on", "at", "to", "for", "of", "and", "or", "with", "about",
    "tell", "me", "what", "which", "who", "how", "why", "when", "can",
    "you", "this", "that", "it", "its", "car", "cars", "compare", "vs",
    "best", "good", "better", "make", "makes", "special", "explain",
}


def load_cars():
    return get_all_cars()


def get_car_by_slug(slug, cars=None):
    if not slug:
        return None
    if cars:
        target = str(slug).strip().lower()
        for car in cars:
            if str(car.get("slug", "")).strip().lower() == target:
                return car
    return loader_get_car_by_slug(slug)


def find_relevant_cars(query, cars, limit=3):
    cleaned = query.lower().strip()
    if not cleaned:
        return []

    raw_tokens = re.findall(r"[a-z0-9]+", cleaned)
    keywords = [t for t in raw_tokens if len(t) > 1 and t not in STOPWORDS]
    if not keywords:
        keywords = [t for t in raw_tokens if len(t) > 1]

    results = []

    for car in cars:
        title_text = f"{car.get('company', '')} {car.get('car_name', '')}".lower()
        slug_text = str(car.get("slug", "")).lower().replace("-", " ")
        mfr = car.get("manufacturer_details") or {}
        searchable_text = " ".join(
            [
                title_text,
                slug_text,
                str(car.get("engine", "")),
                str(car.get("cc_battery_capacity", "")),
                str(car.get("fuel_type", "")),
                str(car.get("horsepower", "")),
                str(car.get("top_speed", "")),
                str(car.get("performance_0_100", "")),
                str(car.get("torque", "")),
                str(mfr.get("country_of_origin", "")),
                str(car.get("story", "")),
                str(car.get("design_notes", "")),
                " ".join(car.get("fun_facts", []) or []),
            ]
        ).lower()

        score = 0

        if title_text.strip() and title_text.strip() in cleaned:
            score += 20
        elif str(car.get("car_name", "")).strip().lower() in cleaned:
            score += 15

        for word in keywords:
            pattern = rf"\b{re.escape(word)}\b"
            if re.search(pattern, title_text):
                score += 8
            elif word in title_text:
                score += 5
            elif re.search(pattern, searchable_text):
                score += 3
            elif word in searchable_text:
                score += 1

        if score > 0:
            results.append((score, car))

    results.sort(key=lambda x: x[0], reverse=True)
    return [car for _, car in results[:limit]]
