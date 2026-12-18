import { useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  AlertTriangle,
  BadgeIndianRupee,
  CarFront,
  ShieldCheck,
  Gauge,
  FileSearch,
  Sparkles,
} from "lucide-react";
import PremiumSectionHeader from "../components/PremiumSectionHeader";
import TyreLoader from "../components/TyreLoader";
import GlassCard from "../components/GlassCard";
import { getUsedCarAdvice } from "../services/aiApi";
import "./UsedCarAdvisor.css";

const SAMPLE_PRESETS = [
  {
    label: "2021 Honda City VX",
    data: {
      car_type: "sedan",
      brand: "Honda",
      model: "City",
      variant: "VX CVT",
      year: "2021",
      fuel_type: "petrol",
      transmission: "cvt",
      kilometers_driven: "28000",
      owner_count: 1,
      asking_price: "975000",
      service_history: "Complete authorized dealer service records",
      accident_history: "none",
      tyre_condition: "good",
      insurance_status: "comprehensive",
      city: "Pune",
      seats: 5,
      condition_notes: "Well maintained single owner city car",
    },
  },
  {
    label: "2017 Creta Diesel (High KM)",
    data: {
      car_type: "suv",
      brand: "Hyundai",
      model: "Creta",
      variant: "1.6 SX",
      year: "2017",
      fuel_type: "diesel",
      transmission: "manual",
      kilometers_driven: "118000",
      owner_count: 3,
      asking_price: "680000",
      service_history: "Partial local workshop bills",
      accident_history: "minor",
      tyre_condition: "needs replacement",
      insurance_status: "third-party",
      city: "Delhi",
      seats: 5,
      condition_notes: "Left fender repainted, slight clutch hardness",
    },
  },
];

function formatInr(amount) {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("en-IN");
}

function UsedCarAdvisor() {
  const [formData, setFormData] = useState({
    car_type: "sedan",
    brand: "",
    model: "",
    variant: "",
    year: "",
    fuel_type: "petrol",
    transmission: "manual",
    kilometers_driven: "",
    owner_count: 1,
    asking_price: "",
    service_history: "",
    accident_history: "none",
    tyre_condition: "good",
    insurance_status: "comprehensive",
    city: "",
    seats: 5,
    condition_notes: "",
  });

  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const updateField = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const applyPreset = (presetData) => {
    setErrorMsg("");
    setFormData(presetData);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!formData.brand.trim() && !formData.model.trim()) {
      setErrorMsg("Please enter at least the vehicle brand or model.");
      return;
    }

    try {
      setLoading(true);
      setResult(null);

      const payload = {
        ...formData,
        year: formData.year ? Number(formData.year) : null,
        kilometers_driven: formData.kilometers_driven
          ? Number(formData.kilometers_driven)
          : 0,
        owner_count: formData.owner_count ? Number(formData.owner_count) : 1,
        asking_price: formData.asking_price ? Number(formData.asking_price) : 0,
        seats: formData.seats ? Number(formData.seats) : 5,
      };

      const res = await getUsedCarAdvice(payload);
      setResult(res.data);
    } catch (error) {
      console.error(error);
      const status = error.response?.status;
      if (status === 401 || status === 403) {
        setErrorMsg("Please sign in to run the Used Car Buying Advisor.");
      } else {
        setErrorMsg(
          error.response?.data?.error ||
            error.response?.data?.detail ||
            "Failed to generate used car advice."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="used-car-page">
      <div className="used-car-bg used-car-bg-1"></div>
      <div className="used-car-bg used-car-bg-2"></div>
      <div className="used-car-bg used-car-bg-3"></div>

      <div className="used-car-container">
        <GlassCard padding="large" hover={false} className="used-hero-shell">
          <div className="used-hero-grid">
            <div className="used-hero-left">
              <PremiumSectionHeader
                kicker="Smart Pre-Owned Advisor"
                title="Used Car Buying Advisor"
                subtitle="Enter the details of a used car and get a practical AI-backed verdict, price guidance, red flags, inspection priorities, and deeper buying confidence."
              />

              <div className="used-hero-stats">
                <div className="used-hero-stat">
                  <Gauge size={18} />
                  <div>
                    <strong>Condition Analysis</strong>
                    <span>Age, usage, and ownership risk</span>
                  </div>
                </div>

                <div className="used-hero-stat">
                  <BadgeIndianRupee size={18} />
                  <div>
                    <strong>Price Guidance</strong>
                    <span>Fair range and upper worth threshold</span>
                  </div>
                </div>

                <div className="used-hero-stat">
                  <FileSearch size={18} />
                  <div>
                    <strong>Inspection Focus</strong>
                    <span>Checklist and warning signs</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="used-hero-right">
              <div className="used-hero-visual">
                <div className="used-hero-badge">
                  <Sparkles size={16} />
                  AI Pre-Owned Scan
                </div>
                <div className="used-hero-card">
                  <CarFront size={36} />
                  <h3>Smarter Used Car Decisions</h3>
                  <p>
                    Get a clearer verdict before you negotiate, inspect, or commit
                    to the deal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        <div className="used-car-layout">
          <GlassCard hover={false} className="used-form-shell">
            <div className="used-panel-top">
              <div className="used-panel-title">
                <CarFront size={20} />
                <h3>Vehicle Input</h3>
              </div>
              <span className="used-panel-badge">AI Form</span>
            </div>

            <div className="used-presets-bar">
              <span>Quick test presets:</span>
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="used-preset-chip"
                  onClick={() => applyPreset(preset.data)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <form className="used-car-form" onSubmit={handleSubmit}>
              <div className="used-form-grid">
                <input
                  placeholder="Brand *"
                  value={formData.brand}
                  onChange={(e) => updateField("brand", e.target.value)}
                />
                <input
                  placeholder="Model *"
                  value={formData.model}
                  onChange={(e) => updateField("model", e.target.value)}
                />
                <input
                  placeholder="Variant"
                  value={formData.variant}
                  onChange={(e) => updateField("variant", e.target.value)}
                />
                <input
                  placeholder="Year (e.g. 2021)"
                  type="number"
                  min="1980"
                  max={new Date().getFullYear() + 1}
                  value={formData.year}
                  onChange={(e) => updateField("year", e.target.value)}
                />
                <input
                  placeholder="Kilometers Driven"
                  type="number"
                  min="0"
                  value={formData.kilometers_driven}
                  onChange={(e) => updateField("kilometers_driven", e.target.value)}
                />
                <input
                  placeholder="Asking Price (INR)"
                  type="number"
                  min="0"
                  value={formData.asking_price}
                  onChange={(e) => updateField("asking_price", e.target.value)}
                />
                <input
                  placeholder="City"
                  value={formData.city}
                  onChange={(e) => updateField("city", e.target.value)}
                />

                <select
                  value={formData.car_type}
                  onChange={(e) => updateField("car_type", e.target.value)}
                >
                  <option value="hatchback">Hatchback</option>
                  <option value="sedan">Sedan</option>
                  <option value="suv">SUV</option>
                  <option value="mpv">MPV</option>
                  <option value="pickup">Pickup</option>
                  <option value="sports">Sports</option>
                  <option value="other">Other</option>
                </select>

                <select
                  value={formData.fuel_type}
                  onChange={(e) => updateField("fuel_type", e.target.value)}
                >
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="electric">Electric</option>
                  <option value="cng">CNG</option>
                </select>

                <select
                  value={formData.transmission}
                  onChange={(e) => updateField("transmission", e.target.value)}
                >
                  <option value="manual">Manual</option>
                  <option value="automatic">Automatic</option>
                  <option value="cvt">CVT</option>
                  <option value="dct">DCT</option>
                </select>

                <select
                  value={formData.owner_count}
                  onChange={(e) => updateField("owner_count", e.target.value)}
                >
                  <option value={1}>1st Owner</option>
                  <option value={2}>2nd Owner</option>
                  <option value={3}>3rd Owner</option>
                  <option value={4}>4+ Owners</option>
                </select>

                <select
                  value={formData.accident_history}
                  onChange={(e) => updateField("accident_history", e.target.value)}
                >
                  <option value="none">No Accident</option>
                  <option value="minor">Minor Accident</option>
                  <option value="major">Major Accident</option>
                  <option value="unknown">Unknown</option>
                </select>

                <select
                  value={formData.tyre_condition}
                  onChange={(e) => updateField("tyre_condition", e.target.value)}
                >
                  <option value="new">New</option>
                  <option value="good">Good</option>
                  <option value="worn">Worn</option>
                  <option value="needs replacement">Needs Replacement</option>
                </select>

                <select
                  value={formData.insurance_status}
                  onChange={(e) => updateField("insurance_status", e.target.value)}
                >
                  <option value="comprehensive">Comprehensive</option>
                  <option value="third-party">Third Party</option>
                  <option value="expired">Expired</option>
                </select>

                <input
                  placeholder="Seats"
                  type="number"
                  min="2"
                  max="12"
                  value={formData.seats}
                  onChange={(e) => updateField("seats", e.target.value)}
                />
              </div>

              <textarea
                placeholder="Service history details (e.g. Complete authorized service record)"
                value={formData.service_history}
                onChange={(e) => updateField("service_history", e.target.value)}
              />

              <textarea
                placeholder="Condition notes (e.g. repainted panels, clutch feel, noises)"
                value={formData.condition_notes}
                onChange={(e) => updateField("condition_notes", e.target.value)}
              />

              {errorMsg && <div className="used-error-banner">{errorMsg}</div>}

              <button type="submit" className="used-car-submit" disabled={loading}>
                {loading ? "Analyzing..." : "Get AI Advice"}
              </button>
            </form>
          </GlassCard>

          <GlassCard hover={false} className="used-result-shell">
            <div className="used-panel-top">
              <div className="used-panel-title">
                <ShieldCheck size={20} />
                <h3>AI Report</h3>
              </div>
              <span className="used-panel-badge">
                {result?.ai_fallback ? "Deterministic Mode" : "Race Garage Theme"}
              </span>
            </div>

            {!result && !loading && (
              <div className="used-empty">
                <div className="used-empty-icon">
                  <CarFront size={34} />
                </div>
                <h3>No report yet</h3>
                <p>Fill the car details and generate your used car buying report.</p>
              </div>
            )}

            {loading && (
              <div className="used-loading-wrap">
                <TyreLoader label="Analyzing the used car..." />
              </div>
            )}

            {result && (
              <div className="used-result">
                <div className="used-verdict-row">
                  <div className={`used-verdict used-verdict--${result.recommendation}`}>
                    {result.recommendation.toUpperCase()}
                  </div>
                  <div className="used-overall-score">
                    Overall Score: <strong>{result.overall_score}/10</strong>
                  </div>
                </div>

                {result.summary_metrics && (
                  <div className="used-metrics-strip">
                    {result.summary_metrics.vehicle_age_years !== null && (
                      <span>
                        Age: <strong>{result.summary_metrics.vehicle_age_years} yrs</strong>
                      </span>
                    )}
                    {result.summary_metrics.avg_km_per_year > 0 && (
                      <span>
                        Avg Usage:{" "}
                        <strong>
                          {formatInr(result.summary_metrics.avg_km_per_year)} km/yr
                        </strong>
                      </span>
                    )}
                  </div>
                )}

                <div className="used-score-grid">
                  {Object.entries(result.scores || {}).map(([key, value]) => (
                    <div key={key} className="used-score-card">
                      <span>{key.replaceAll("_", " ")}</span>
                      <strong>{value}/10</strong>
                    </div>
                  ))}
                </div>

                <div className="used-price-boxes">
                  <div className="used-price-box">
                    <BadgeIndianRupee size={18} />
                    <div>
                      <span>Fair Price Range</span>
                      <strong>
                        ₹{formatInr(result.fair_price_range.low)} - ₹
                        {formatInr(result.fair_price_range.high)}
                      </strong>
                    </div>
                  </div>

                  <div className="used-price-box">
                    <AlertTriangle size={18} />
                    <div>
                      <span>Not Worth Above</span>
                      <strong>₹{formatInr(result.not_worth_above)}</strong>
                    </div>
                  </div>
                </div>

                <div className="used-list-block">
                  <h4>Inspection Checklist</h4>
                  <ul>
                    {result.inspection_checklist.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="used-list-block">
                  <h4>Red Flags</h4>
                  {result.red_flags.length ? (
                    <ul>
                      {result.red_flags.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="used-no-redflags">
                      <ShieldCheck size={16} />
                      No major red flags detected in the current input.
                    </p>
                  )}
                </div>

                <div className="used-analysis">
                  <ReactMarkdown>{result.analysis}</ReactMarkdown>
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

export default UsedCarAdvisor;
