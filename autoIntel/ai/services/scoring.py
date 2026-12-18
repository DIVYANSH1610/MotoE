from datetime import datetime


def clamp(value, minimum=0, maximum=10):
    return max(minimum, min(maximum, round(value, 1)))


def _safe_int(value, default=None):
    if value is None or value == "":
        return default
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return default


def validate_used_car_input(data):
    if not isinstance(data, dict):
        return "Invalid request payload."

    brand = str(data.get("brand") or "").strip()
    model = str(data.get("model") or "").strip()
    if not brand and not model:
        return "Please enter at least the vehicle brand or model."

    current_year = datetime.now().year
    raw_year = data.get("year")
    if raw_year not in (None, ""):
        year = _safe_int(raw_year)
        if year is None or year < 1980 or year > current_year + 1:
            return f"Year must be between 1980 and {current_year + 1}."

    raw_km = data.get("kilometers_driven")
    if raw_km not in (None, ""):
        km = _safe_int(raw_km)
        if km is None or km < 0 or km > 2000000:
            return "Kilometers driven must be a valid non-negative number."

    raw_price = data.get("asking_price")
    if raw_price not in (None, ""):
        price = _safe_int(raw_price)
        if price is None or price < 0:
            return "Asking price must be a non-negative number."

    raw_owners = data.get("owner_count")
    if raw_owners not in (None, ""):
        owners = _safe_int(raw_owners)
        if owners is None or owners < 1 or owners > 15:
            return "Owner count must be between 1 and 15."

    return None


def compute_age(year):
    current_year = datetime.now().year
    parsed = _safe_int(year)
    if parsed is None:
        return None
    return max(0, current_year - parsed)


def score_age(year):
    age = compute_age(year)
    if age is None:
        return 5.0
    if age <= 2:
        return 9.0
    if age <= 4:
        return 8.2
    if age <= 6:
        return 7.4
    if age <= 8:
        return 6.5
    if age <= 10:
        return 5.6
    if age <= 12:
        return 4.8
    return 3.8


def score_mileage(km, year):
    if not km or km <= 0:
        return 6.0

    age = compute_age(year)
    if age is None or age <= 0:
        if km <= 20000:
            return 8.5
        if km <= 50000:
            return 7.0
        if km <= 80000:
            return 5.8
        return 4.5

    expected_km = age * 12000
    ratio = km / max(expected_km, 1)

    if ratio <= 0.7:
        return 9.0
    if ratio <= 1.0:
        return 8.0
    if ratio <= 1.25:
        return 6.8
    if ratio <= 1.5:
        return 5.6
    if ratio <= 2.0:
        return 4.2
    return 3.2


def score_owner_count(owner_count):
    owner_count = _safe_int(owner_count, 1)
    if owner_count <= 1:
        return 9.0
    if owner_count == 2:
        return 7.0
    if owner_count == 3:
        return 5.2
    return 3.8


def score_service_history(service_history):
    text = (service_history or "").strip().lower()
    if not text:
        return 4.8
    if "complete" in text or "full" in text or "authorized" in text or "dealer" in text:
        return 8.8
    if "partial" in text or "some" in text or "local" in text:
        return 6.3
    return 5.8


def score_accident_history(accident_history):
    value = (accident_history or "unknown").strip().lower()
    if value == "none":
        return 9.0
    if value == "minor":
        return 6.0
    if value == "major":
        return 2.5
    return 4.5


def score_tyre_condition(tyre_condition):
    value = (tyre_condition or "good").strip().lower()
    if value == "new":
        return 9.0
    if value == "good":
        return 7.5
    if value == "worn":
        return 5.0
    if value == "needs replacement":
        return 2.8
    return 5.5


def score_insurance_status(insurance_status):
    value = (insurance_status or "expired").strip().lower()
    if value == "comprehensive":
        return 8.5
    if value == "third-party":
        return 6.0
    if value == "expired":
        return 3.5
    return 5.0


def score_price_value(asking_price, year, km, owner_count, accident_history):
    if not asking_price or asking_price <= 0:
        return 5.5

    age = compute_age(year)
    if age is None:
        age = 7

    base = 8.5
    base -= min(age * 0.35, 3.2)
    base -= min((km or 0) / 50000, 2.5) * 0.6
    base -= max(0, (owner_count or 1) - 1) * 0.6

    if (accident_history or "").lower() == "major":
        base -= 1.8
    elif (accident_history or "").lower() == "minor":
        base -= 0.7

    if asking_price >= 1500000:
        base -= 0.8
    elif asking_price >= 800000:
        base -= 0.4

    return clamp(base)


def estimate_fair_price_range(data, scores):
    asking_price = _safe_int(data.get("asking_price"), 0)

    if asking_price <= 0:
        return {"low": 0, "high": 0}, 0

    weighted_score = (
        scores["age_condition"] * 0.18
        + scores["mileage_health"] * 0.18
        + scores["ownership_history"] * 0.10
        + scores["service_history"] * 0.14
        + scores["accident_risk"] * 0.16
        + scores["tyre_condition"] * 0.08
        + scores["insurance_status"] * 0.06
        + scores["price_value"] * 0.10
    )

    if weighted_score >= 8.0:
        multiplier_low = 0.95
        multiplier_high = 1.05
        not_worth_above = asking_price * 1.08
    elif weighted_score >= 6.5:
        multiplier_low = 0.88
        multiplier_high = 0.98
        not_worth_above = asking_price * 1.00
    elif weighted_score >= 5.0:
        multiplier_low = 0.78
        multiplier_high = 0.90
        not_worth_above = asking_price * 0.92
    else:
        multiplier_low = 0.60
        multiplier_high = 0.78
        not_worth_above = asking_price * 0.82

    fair_range = {
        "low": int(round(asking_price * multiplier_low, -3)),
        "high": int(round(asking_price * multiplier_high, -3)),
    }
    not_worth_above = int(round(not_worth_above, -3))

    return fair_range, not_worth_above


def build_red_flags(data, scores):
    red_flags = []

    if _safe_int(data.get("owner_count"), 1) >= 3:
        red_flags.append("Higher owner count reduces resale confidence and often hints at inconsistent long-term care.")

    accident = (data.get("accident_history") or "").lower()
    if accident == "major":
        red_flags.append("Major accident history is a serious structural and resale risk.")
    elif accident == "minor":
        red_flags.append("Minor accident history should be verified carefully for repair quality.")
    elif accident == "unknown":
        red_flags.append("Accident history is marked unknown — verify insurance claim records and panel paint thickness.")

    if _safe_int(data.get("kilometers_driven"), 0) >= 100000:
        red_flags.append("High mileage raises the chance of suspension, clutch, gearbox, and engine wear.")

    if (data.get("insurance_status") or "").lower() == "expired":
        red_flags.append("Expired insurance may indicate poor upkeep or delayed paperwork attention.")

    if (data.get("tyre_condition") or "").lower() == "needs replacement":
        red_flags.append("Tyres need immediate replacement, which adds direct post-purchase cost.")

    service_history = (data.get("service_history") or "").strip()
    if not service_history:
        red_flags.append("Missing or unclear service history reduces confidence in maintenance quality.")

    notes = (data.get("condition_notes") or "").lower()
    severe_notes = ["flood", "water damage", "chassis", "rust", "smoke", "overheat", "transmission slip", "airbag"]
    found_notes = [kw for kw in severe_notes if kw in notes]
    if found_notes:
        red_flags.append(
            f"Condition notes mention potential concern areas ({', '.join(found_notes)}) requiring specialist verification."
        )

    return red_flags


def build_inspection_checklist(data):
    checklist = [
        "Check engine idle quality, unusual sounds, smoke, and cold-start behavior.",
        "Inspect clutch, gearbox shifts, and test-drive response under load.",
        "Look for repaint mismatch, panel gaps, weld marks, and accident repair signs.",
        "Inspect suspension noise, steering alignment, and uneven tyre wear.",
        "Verify service records, insurance papers, RC details, and ownership transfer history.",
    ]

    fuel = (data.get("fuel_type") or "").lower()
    if fuel == "diesel":
        checklist.append("Inspect turbo response, injector health, DPF/EGR condition, and diesel smoke levels.")
    elif fuel == "electric":
        checklist.append("Request a battery State of Health (SoH) report, fast-charging behavior, and thermal cooling check.")
    elif fuel == "hybrid":
        checklist.append("Verify hybrid battery health diagnostics and regenerative braking transition smoothness.")
    elif fuel == "cng":
        checklist.append("Check CNG cylinder hydro-test validity, RC endorsement, and valve/injector tuning.")

    if (data.get("transmission") or "").lower() in {"automatic", "cvt", "dct"}:
        checklist.append("Check transmission smoothness, hesitation, creep behavior, and gearbox fluid service history.")

    if (data.get("accident_history") or "").lower() in {"minor", "major", "unknown"}:
        checklist.append("Get the underbody, apron, and structural members inspected on a lift at a trusted workshop.")

    return checklist


def build_recommendation(overall_score, red_flags):
    severe_flag = any(
        phrase in " ".join(red_flags).lower()
        for phrase in ["major accident", "structural", "serious", "flood", "water damage", "chassis"]
    )

    if severe_flag and overall_score < 6.5:
        return "avoid"

    if overall_score >= 8.0:
        return "buy"
    if overall_score >= 6.5:
        return "cautious-buy"
    if overall_score >= 5.0:
        return "negotiate-hard"
    return "avoid"


def score_used_car(data):
    year = _safe_int(data.get("year"))
    km = _safe_int(data.get("kilometers_driven"), 0)
    owners = _safe_int(data.get("owner_count"), 1)
    asking_price = _safe_int(data.get("asking_price"), 0)
    age = compute_age(year)

    scores = {
        "age_condition": score_age(year),
        "mileage_health": score_mileage(km, year),
        "ownership_history": score_owner_count(owners),
        "service_history": score_service_history(data.get("service_history")),
        "accident_risk": score_accident_history(data.get("accident_history")),
        "tyre_condition": score_tyre_condition(data.get("tyre_condition")),
        "insurance_status": score_insurance_status(data.get("insurance_status")),
        "price_value": score_price_value(
            asking_price,
            year,
            km,
            owners,
            data.get("accident_history"),
        ),
    }

    overall_score = clamp(
        (
            scores["age_condition"] * 0.16
            + scores["mileage_health"] * 0.18
            + scores["ownership_history"] * 0.10
            + scores["service_history"] * 0.15
            + scores["accident_risk"] * 0.18
            + scores["tyre_condition"] * 0.08
            + scores["insurance_status"] * 0.05
            + scores["price_value"] * 0.10
        )
    )

    red_flags = build_red_flags(data, scores)
    fair_price_range, not_worth_above = estimate_fair_price_range(data, scores)
    inspection_checklist = build_inspection_checklist(data)
    recommendation = build_recommendation(overall_score, red_flags)

    avg_km_per_year = round(km / max(age or 1, 1)) if km > 0 else 0

    return {
        "recommendation": recommendation,
        "overall_score": overall_score,
        "scores": scores,
        "fair_price_range": fair_price_range,
        "not_worth_above": not_worth_above,
        "red_flags": red_flags,
        "inspection_checklist": inspection_checklist,
        "summary_metrics": {
            "vehicle_age_years": age,
            "avg_km_per_year": avg_km_per_year,
        },
    }
