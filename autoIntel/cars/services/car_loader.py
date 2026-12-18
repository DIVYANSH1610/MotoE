# cars/services/car_loader.py

import json
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
DATA_FILE = BASE_DIR / "data" / "carsFullDataset.json"

_CAR_CACHE = {
    "mtime": None,
    "cars": [],
}


def _parse_first_number(value):
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    cleaned = str(value).replace(",", "")
    match = re.search(r"\d+(?:\.\d+)?", cleaned)
    return float(match.group(0)) if match else None


def _normalize_fuel_type(raw_fuel):
    text = str(raw_fuel or "").strip()
    lowered = text.lower()
    if "hyrbrid" in lowered or "hybrid" in lowered:
        if "plug" in lowered:
            return "Plug-in Hybrid"
        return "Hybrid"
    if lowered == "petrol":
        return "Petrol"
    if lowered == "diesel":
        return "Diesel"
    if lowered == "electric":
        return "Electric"
    return text


def load_all_cars():
    try:
        mtime = DATA_FILE.stat().st_mtime
        if _CAR_CACHE["mtime"] == mtime and _CAR_CACHE["cars"]:
            return _CAR_CACHE["cars"]

        with open(DATA_FILE, "r", encoding="utf-8") as file:
            data = json.load(file)

        cars = data if isinstance(data, list) else []
        _CAR_CACHE["mtime"] = mtime
        _CAR_CACHE["cars"] = cars
        return cars
    except Exception as e:
        print(f"[CAR LOADER ERROR] {e}")
        return []


def normalize_car(car):
    company = str(car.get("company", "")).strip()
    car_name = str(car.get("car_name", "")).strip()
    fuel_type = _normalize_fuel_type(car.get("fuel_type", ""))

    return {
        **car,
        "brand": company,
        "model": car_name,
        "generation": "",
        "fuel_type": fuel_type,
        "horsepower_num": _parse_first_number(car.get("horsepower")),
        "top_speed_num": _parse_first_number(car.get("top_speed")),
        "acceleration_num": _parse_first_number(car.get("performance_0_100")),
        "price_num": _parse_first_number(car.get("price")),
        "torque_num": _parse_first_number(car.get("torque")),
        "seats_num": _parse_first_number(car.get("seats")),
    }


def get_car_by_slug(slug: str):
    if not slug:
        return None
    target = str(slug).strip().lower()
    cars = load_all_cars()
    for car in cars:
        if str(car.get("slug", "")).strip().lower() == target:
            return normalize_car(car)
    return None


def get_all_cars():
    return [normalize_car(car) for car in load_all_cars()]


def filter_and_sort_cars(cars, search="", company="", fuel_type="", sort=""):
    result = list(cars)

    if search:
        q = search.strip().lower()
        result = [
            car
            for car in result
            if q in str(car.get("car_name", "")).lower()
            or q in str(car.get("company", "")).lower()
            or q in str(car.get("engine", "")).lower()
            or q in str(car.get("fuel_type", "")).lower()
            or q in str(car.get("slug", "")).lower()
        ]

    if company and company.lower() != "all":
        target_company = company.strip().lower()
        result = [
            car
            for car in result
            if str(car.get("company", "")).strip().lower() == target_company
        ]

    if fuel_type and fuel_type.lower() != "all":
        target_fuel = fuel_type.strip().lower()
        result = [
            car
            for car in result
            if str(car.get("fuel_type", "")).strip().lower() == target_fuel
        ]

    if sort == "hp_desc":
        result.sort(key=lambda c: c.get("horsepower_num") or 0, reverse=True)
    elif sort == "speed_desc":
        result.sort(key=lambda c: c.get("top_speed_num") or 0, reverse=True)
    elif sort == "accel_asc":
        result.sort(key=lambda c: c.get("acceleration_num") or 999)
    elif sort == "price_asc":
        result.sort(key=lambda c: c.get("price_num") or float("inf"))
    elif sort == "price_desc":
        result.sort(key=lambda c: c.get("price_num") or 0, reverse=True)

    return result
