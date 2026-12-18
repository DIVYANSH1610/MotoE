import os
from dotenv import load_dotenv
from google import genai
from .rag import load_cars, find_relevant_cars, get_car_by_slug

load_dotenv()

MODEL_NAME = "gemini-2.5-flash"


def get_client():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY is missing.")
    return genai.Client(api_key=api_key)


def build_car_context(car):
    if not car:
        return ""

    mfr = car.get("manufacturer_details") or {}
    return f"""
Selected Car Context:
Company: {car.get("company", "N/A")}
Car Name: {car.get("car_name", "N/A")}
Slug: {car.get("slug", "N/A")}
Manufacturer: {mfr.get("manufacturer", "N/A")} ({mfr.get("country_of_origin", "N/A")})
Segment/Division: {mfr.get("division", "N/A")}
Engine: {car.get("engine", "N/A")}
CC/Battery Capacity: {car.get("cc_battery_capacity", "N/A")}
Horsepower: {car.get("horsepower", "N/A")}
Top Speed: {car.get("top_speed", "N/A")}
0-100: {car.get("performance_0_100", "N/A")}
Price: {car.get("price", "N/A")}
Fuel Type: {car.get("fuel_type", "N/A")}
Seats: {car.get("seats", "N/A")}
Torque: {car.get("torque", "N/A")}
Story: {car.get("story", "N/A")}
Design Notes: {car.get("design_notes", "N/A")}
Fun Facts: {", ".join(car.get("fun_facts", []) or [])}
"""


def _format_history(history):
    if not isinstance(history, list) or not history:
        return ""

    lines = []
    for item in history[-6:]:
        if not isinstance(item, dict):
            continue
        role = "User" if item.get("role") == "user" else "Assistant"
        content = str(item.get("content") or "").strip()
        if content:
            lines.append(f"{role}: {content[:800]}")
    if not lines:
        return ""
    return "\nRecent Conversation:\n" + "\n".join(lines)


def _fallback_garage_response(prompt: str, selected_car, relevant_cars) -> str:
    target = selected_car or (relevant_cars[0] if relevant_cars else None)
    if not target:
        return (
            "## Overview\n"
            "Live AI generation is temporarily unavailable, and no exact match was found in the local garage catalog.\n\n"
            "## Practical Take\n"
            "Try asking about one of the 30 machines in the AutoIntel catalog (e.g., Ferrari SF90 Stradale, Bugatti Chiron, Porsche 911 Turbo S, or Nissan GT-R)."
        )

    facts = target.get("fun_facts") or []
    fact_lines = "\n".join(f"- {f}" for f in facts[:3]) or "- Flagship catalog entry in AutoIntel Garage"

    return f"""## Overview
{target.get("company")} {target.get("car_name")} is powered by a {target.get("engine", "performance")} powertrain producing {target.get("horsepower", "N/A")} and {target.get("torque", "N/A")} of torque. {target.get("story", "")}

## Key Highlights
- **Power & Speed:** {target.get("horsepower", "N/A")} | Top Speed: {target.get("top_speed", "N/A")} | 0–100 km/h: {target.get("performance_0_100", "N/A")}
- **Powertrain:** {target.get("engine", "N/A")} ({target.get("cc_battery_capacity", "N/A")}) — {target.get("fuel_type", "N/A")}
- **Price & Cabin:** {target.get("price", "N/A")} • {target.get("seats", "N/A")} seats

## Technical Insight
{target.get("design_notes", "Engineered around aerodynamic efficiency and focused driving dynamics.")}

{fact_lines}

## Practical Take
Showing dataset-grounded intelligence for **{target.get("company")} {target.get("car_name")}** (live Gemini response was unavailable for "{prompt[:80]}")."""


def generate_response(prompt: str, context_car_slug: str = "", history=None) -> str:
    cars = load_cars()
    selected_car = get_car_by_slug(context_car_slug, cars) if context_car_slug else None
    relevant_cars = find_relevant_cars(prompt, cars)

    context_parts = []
    if selected_car:
        context_parts.append(build_car_context(selected_car))

    other_relevant = [
        c for c in relevant_cars if not selected_car or c.get("slug") != selected_car.get("slug")
    ]
    if other_relevant:
        related_context = "\n\nRelated Car Data:\n"
        for car in other_relevant:
            related_context += f"""
Company: {car.get("company", "N/A")}
Car Name: {car.get("car_name", "N/A")}
Slug: {car.get("slug", "N/A")}
Engine: {car.get("engine", "N/A")} ({car.get("cc_battery_capacity", "N/A")})
Horsepower: {car.get("horsepower", "N/A")}
Top Speed: {car.get("top_speed", "N/A")}
0-100: {car.get("performance_0_100", "N/A")}
Price: {car.get("price", "N/A")}
Fuel Type: {car.get("fuel_type", "N/A")}
Torque: {car.get("torque", "N/A")}
Story: {car.get("story", "N/A")}
"""
        context_parts.append(related_context)

    context = "\n".join(context_parts).strip()
    history_block = _format_history(history)

    if context:
        full_prompt = f"""
You are an expert automotive AI assistant for AutoIntel Garage, a premium car platform.

Use the provided car data when relevant.
If a selected car context is provided, prioritize answering with respect to that car.
If matching car data is available, prefer that over generic knowledge.
If something is not in the dataset, you may use general automotive knowledge.

IMPORTANT RESPONSE RULES:
- Write in clean markdown format
- Use short clear sections with headings
- Use bullet points where useful
- Keep the answer readable and premium
- Do not hallucinate exact specs if they are not provided

Preferred response structure:
## Overview
2-4 lines

## Key Highlights
- point
- point
- point

## Technical Insight
short paragraph or bullets

## Practical Take
short useful conclusion for the user

Context:
{context}
{history_block}

User Question:
{prompt}
"""
    else:
        full_prompt = f"""
You are an expert automotive AI assistant for AutoIntel Garage, a premium car platform.

No matching dataset entry was found.
Answer using general automotive knowledge.

IMPORTANT RESPONSE RULES:
- Write in clean markdown format
- Use short clear sections with headings
- Use bullet points where useful
- Keep the answer readable and premium
- Be accurate and practical

Preferred response structure:
## Overview
2-4 lines

## Key Highlights
- point
- point
- point

## Technical Insight
short paragraph or bullets

## Practical Take
short useful conclusion for the user
{history_block}

User Question:
{prompt}
"""

    try:
        client = get_client()
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=full_prompt,
        )
        text = (response.text or "").strip()
        if text:
            return text
    except Exception as exc:
        print(f"[AI GARAGE FALLBACK] {exc}")

    return _fallback_garage_response(prompt, selected_car, relevant_cars)


def _fallback_used_car_advice(user_data: dict, scoring_result: dict) -> str:
    brand = user_data.get("brand") or "Selected"
    model = user_data.get("model") or "Vehicle"
    year = user_data.get("year") or "N/A"
    rec = scoring_result.get("recommendation", "cautious-buy").upper()
    score = scoring_result.get("overall_score", 0)
    fair = scoring_result.get("fair_price_range") or {}
    not_worth = scoring_result.get("not_worth_above", 0)
    red_flags = scoring_result.get("red_flags") or []
    checklist = scoring_result.get("inspection_checklist") or []

    risk_bullets = "\n".join(f"- {r}" for r in red_flags) or "- No severe red flags found in submitted inputs; still verify service records physically."
    inspect_bullets = "\n".join(f"- {c}" for c in checklist[:5])

    return f"""## Verdict
**{rec}** — The {year} {brand} {model} scores **{score}/10** on our multi-factor pre-owned evaluation.

## Why This Verdict
The overall score weighs vehicle age, annual mileage usage, ownership count, documented service history, accident exposure, tyre wear, and insurance validity.

## Price Guidance
- **Estimated Fair Range:** ₹{fair.get('low', 0):,} – ₹{fair.get('high', 0):,}
- **Walk-away Threshold:** Avoid paying above **₹{not_worth:,}** unless verified authorized-service records and pristine mechanical condition justify a premium.

## Key Risks
{risk_bullets}

## Inspection Priorities
{inspect_bullets}

## Final Advice
Use the fair price band above as your negotiation anchor and insist on an OBD scan plus a physical lift inspection before finalizing payment."""


def generate_used_car_advice(user_data: dict, scoring_result: dict):
    full_prompt = f"""
You are a premium used car buying advisor for the Indian market.

You must provide a practical, decisive evaluation based on the available data.
Do not ask for more data unless the input is almost empty.
If some data is limited, make cautious assumptions and clearly mention uncertainty.

You are given:
1. User-submitted vehicle details
2. Backend-generated scoring output

Your response must feel like a real pre-owned intelligence report.

Required response format:
## Verdict
A direct recommendation in 2-3 lines.

## Why This Verdict
Explain why the vehicle falls into this category.

## Price Guidance
Discuss the fair range, asking price comfort, and negotiation angle.

## Key Risks
Use bullet points.

## Inspection Priorities
Use bullet points.

## Final Advice
A practical closing recommendation with buyer confidence.

Important rules:
- Be decisive
- Be practical
- Use the scoring output as the backbone
- Do not respond by saying you need more data
- Do not invent exact numbers beyond the given scoring result
- Keep the tone premium, researched, and buyer-focused

User Data:
{user_data}

Scoring Result:
{scoring_result}
"""

    try:
        client = get_client()
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=full_prompt,
        )
        text = (response.text or "").strip()
        if text:
            return text, False
    except Exception as exc:
        print(f"[USED CAR ADVISOR FALLBACK] {exc}")

    return _fallback_used_car_advice(user_data, scoring_result), True


def _fallback_comparison(cars, focus: str) -> str:
    fastest_accel = min(cars, key=lambda c: c.get("acceleration_num") or 999)
    highest_hp = max(cars, key=lambda c: c.get("horsepower_num") or 0)
    highest_speed = max(cars, key=lambda c: c.get("top_speed_num") or 0)
    lowest_price = min(cars, key=lambda c: c.get("price_num") or float("inf"))

    names = " vs ".join(f"{c['company']} {c['car_name']}" for c in cars)
    focus_note = f" with focus on **{focus}**" if focus else ""

    return f"""## Head-to-Head Summary
Comparing **{names}**{focus_note} highlights clear engineering trade-offs across raw output, top-end velocity, launch pace, and value.

## Category Leaders
- **Peak Horsepower:** {highest_hp['company']} {highest_hp['car_name']} ({highest_hp.get('horsepower', 'N/A')})
- **Top Speed:** {highest_speed['company']} {highest_speed['car_name']} ({highest_speed.get('top_speed', 'N/A')})
- **Fastest 0–100 km/h:** {fastest_accel['company']} {fastest_accel['car_name']} ({fastest_accel.get('performance_0_100', 'N/A')})
- **Most Accessible Price:** {lowest_price['company']} {lowest_price['car_name']} ({lowest_price.get('price', 'N/A')})

## Practical Verdict
Choose **{highest_hp['company']} {highest_hp['car_name']}** for outright dominance in numbers, or **{lowest_price['company']} {lowest_price['car_name']}** for stronger price-to-performance value."""


def generate_car_comparison(cars: list, focus: str = ""):
    car_blocks = "\n\n".join(build_car_context(car) for car in cars)
    focus_line = f"Buyer Priority / Focus: {focus}" if focus else "Buyer Priority / Focus: Balanced enthusiast comparison"

    full_prompt = f"""
You are a senior automotive telemetry engineer and buyer advisor for AutoIntel Garage.
Compare the following vehicles head-to-head using ONLY the provided dataset specs and authentic engineering context.

{focus_line}

Vehicles:
{car_blocks}

Required Markdown Structure:
## Head-to-Head Summary
2-4 crisp lines framing what separates these machines.

## Performance & Engineering Edge
Bullet points comparing powertrain, horsepower, torque, 0-100 km/h, and top speed.

## Ownership & Practicality Trade-off
Compare seating, fuel/hybrid/EV architecture, and price positioning.

## Final Verdict
Clear recommendation for who should pick which machine.
"""

    try:
        client = get_client()
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=full_prompt,
        )
        text = (response.text or "").strip()
        if text:
            return text, False
    except Exception as exc:
        print(f"[AI COMPARE FALLBACK] {exc}")

    return _fallback_comparison(cars, focus), True
