import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  Scale,
  Bot,
  Bookmark,
  Plus,
  X,
  Sparkles,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";

import { getCars, saveComparison } from "../services/api";
import { askCompareAI } from "../services/aiApi";
import { resolveImageUrl } from "../utils/resolveImageUrl";
import { useAuth } from "../context/authContext";
import PremiumSectionHeader from "../components/PremiumSectionHeader";
import GlassCard from "../components/GlassCard";
import ComparePanel from "../components/ComparePanel";
import TyreLoader from "../components/TyreLoader";
import "./Compare.css";

const PRESET_MATCHUPS = [
  {
    label: "SF90 Stradale vs Chiron",
    slugs: ["ferrari-sf90-stradale", "bugatti-chiron"],
  },
  {
    label: "911 Turbo S vs Nissan GT-R",
    slugs: ["porsche-911-turbo-s", "nissan-gt-r"],
  },
  {
    label: "Phantom vs Flying Spur",
    slugs: ["rolls-royce-phantom", "bentley-flying-spur"],
  },
];

function Compare() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, compareSlugs, setCompareSlugs } = useAuth();

  const [allCars, setAllCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [focus, setFocus] = useState("Balanced performance and ownership");
  const [aiVerdict, setAiVerdict] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    getCars()
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.cars || [];
        setAllCars(data);
      })
      .catch((err) => console.error("Failed to fetch cars:", err))
      .finally(() => setLoading(false));
  }, []);

  // Support deep links like /compare?cars=slug1,slug2
  useEffect(() => {
    const param = searchParams.get("cars");
    if (!param) return;
    const parsed = param
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
    if (parsed.length >= 2) {
      setCompareSlugs(parsed);
    }
  }, [searchParams, setCompareSlugs]);

  const selectedCars = useMemo(() => {
    return compareSlugs
      .map((slug) => allCars.find((c) => c.slug === slug))
      .filter(Boolean);
  }, [compareSlugs, allCars]);

  const updateSlot = (index, newSlug) => {
    setAiVerdict("");
    setAiError("");
    setSaveMessage("");

    setCompareSlugs((prev) => {
      const next = [...prev];
      if (!newSlug) {
        next.splice(index, 1);
      } else if (index < next.length) {
        next[index] = newSlug;
      } else if (next.length < 3) {
        next.push(newSlug);
      }
      const deduped = Array.from(new Set(next)).slice(0, 3);
      if (deduped.length) {
        setSearchParams({ cars: deduped.join(",") }, { replace: true });
      } else {
        setSearchParams({}, { replace: true });
      }
      return deduped;
    });
  };

  const applyPreset = (slugs) => {
    const valid = slugs.filter((s) => allCars.some((c) => c.slug === s));
    if (valid.length >= 2) {
      setCompareSlugs(valid);
      setSearchParams({ cars: valid.join(",") }, { replace: true });
      setAiVerdict("");
      setAiError("");
      setSaveMessage("");
    }
  };

  const handleRunAICompare = async () => {
    if (selectedCars.length < 2 || aiLoading) return;
    if (!user) {
      navigate("/login", {
        state: {
          from: `/compare?cars=${selectedCars.map((c) => c.slug).join(",")}`,
          reason: "Please sign in to generate an AI Head-to-Head Verdict.",
        },
      });
      return;
    }
    setAiError("");
    setAiLoading(true);
    try {
      const res = await askCompareAI({
        car_slugs: selectedCars.map((c) => c.slug),
        focus,
      });
      setAiVerdict(res.data.verdict || "");
    } catch (err) {
      const status = err.response?.status;
      if (status === 401 || status === 403) {
        setAiError("Please sign in to generate an AI Comparison Verdict.");
      } else {
        setAiError(err.response?.data?.error || "Failed to generate AI verdict.");
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveComparison = async () => {
    if (selectedCars.length < 2) return;
    setSaveMessage("");
    setAiError("");
    if (!user) {
      navigate("/login", {
        state: {
          from: `/compare?cars=${selectedCars.map((c) => c.slug).join(",")}`,
          reason: "Please sign in to save comparisons to your Dashboard.",
        },
      });
      return;
    }
    try {
      await saveComparison({
        car_slugs: selectedCars.map((c) => c.slug),
      });
      setSaveMessage("Comparison saved to your Dashboard!");
    } catch (err) {
      setAiError(err.response?.data?.detail || "Could not save comparison.");
    }
  };

  const slotCount = Math.min(3, Math.max(2, compareSlugs.length + (compareSlugs.length < 3 ? 1 : 0)));

  return (
    <div className="compare-page">
      <div className="compare-bg compare-bg-1" />
      <div className="compare-bg compare-bg-2" />

      <div className="compare-container">
        <GlassCard padding="large" hover={false} className="compare-hero">
          <div className="compare-hero-top">
            <PremiumSectionHeader
              kicker="Telemetry Arena"
              title="Compare Machines"
              subtitle="Line up 2 or 3 cars side-by-side across power, speed, sprint times, pricing, and get an AI head-to-head verdict."
            />

            <div className="compare-presets">
              <span>Quick matchups:</span>
              {PRESET_MATCHUPS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="compare-preset-btn"
                  onClick={() => applyPreset(preset.slugs)}
                >
                  <Sparkles size={13} />
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </GlassCard>

        {loading ? (
          <TyreLoader label="Loading catalog for comparison..." />
        ) : (
          <>
            <div className="compare-slots-grid">
              {Array.from({ length: slotCount }).map((_, idx) => {
                const currentSlug = compareSlugs[idx] || "";
                const car = allCars.find((c) => c.slug === currentSlug);

                return (
                  <div key={`slot-${idx}`} className="compare-slot-card">
                    <div className="compare-slot-top">
                      <span>Machine Slot 0{idx + 1}</span>
                      {car && (
                        <button
                          type="button"
                          className="compare-slot-remove"
                          onClick={() => updateSlot(idx, "")}
                          title="Remove from slot"
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>

                    <select
                      className="compare-slot-select"
                      value={currentSlug}
                      onChange={(e) => updateSlot(idx, e.target.value)}
                      aria-label={`Select car for slot ${idx + 1}`}
                    >
                      <option value="">
                        {idx < 2 ? "Select a car..." : "+ Add 3rd car (optional)"}
                      </option>
                      {allCars.map((option) => (
                        <option
                          key={option.slug}
                          value={option.slug}
                          disabled={
                            compareSlugs.includes(option.slug) &&
                            option.slug !== currentSlug
                          }
                        >
                          {option.company} — {option.car_name} ({option.horsepower})
                        </option>
                      ))}
                    </select>

                    {car ? (
                      <div className="compare-slot-preview">
                        <img
                          src={resolveImageUrl(car.image)}
                          alt={car.car_name}
                          loading="lazy"
                        />
                        <div className="compare-slot-meta">
                          <strong>{car.car_name}</strong>
                          <span>
                            {car.company} • {car.price}
                          </span>
                          <Link to={`/cars/${car.slug}`} className="compare-slot-link">
                            View specs <ExternalLink size={13} />
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <div className="compare-slot-empty">
                        <Plus size={24} />
                        <p>Choose a machine above to inspect telemetry</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {selectedCars.length < 2 ? (
              <GlassCard hover={false} className="compare-need-two">
                <Scale size={32} />
                <h3>Select at least 2 cars to compare</h3>
                <p>
                  Pick two machines from the slots above, choose a quick matchup, or
                  add cars from the Home garage cards.
                </p>
              </GlassCard>
            ) : (
              <>
                <GlassCard hover={false} className="compare-matrix-shell">
                  <div className="compare-actions-bar">
                    <div className="compare-focus-group">
                      <label htmlFor="compare-focus">AI Verdict Priority:</label>
                      <select
                        id="compare-focus"
                        value={focus}
                        onChange={(e) => setFocus(e.target.value)}
                      >
                        <option value="Balanced performance and ownership">
                          Balanced Enthusiast
                        </option>
                        <option value="Track speed, acceleration, and engineering">
                          Track Performance
                        </option>
                        <option value="Daily comfort, seats, and practicality">
                          Daily Practicality
                        </option>
                        <option value="Value for money and price-to-performance">
                          Value for Money
                        </option>
                      </select>
                    </div>

                    <div className="compare-cta-group">
                      <button
                        type="button"
                        className="compare-save-btn"
                        onClick={handleSaveComparison}
                      >
                        <Bookmark size={16} />
                        Save Comparison
                      </button>

                      <button
                        type="button"
                        className="compare-ai-btn"
                        onClick={handleRunAICompare}
                        disabled={aiLoading}
                      >
                        <Bot size={16} />
                        {aiLoading ? "Analyzing..." : "Get AI Verdict"}
                      </button>
                    </div>
                  </div>

                  {saveMessage && (
                    <div className="compare-success-banner">
                      <CheckCircle2 size={16} /> {saveMessage}
                    </div>
                  )}

                  {aiError && <div className="compare-error-banner">{aiError}</div>}

                  <ComparePanel cars={selectedCars} />
                </GlassCard>

                {(aiLoading || aiVerdict) && (
                  <GlassCard hover={false} className="compare-verdict-card">
                    <div className="compare-verdict-head">
                      <Bot size={20} />
                      <h3>AI Head-to-Head Verdict</h3>
                    </div>
                    {aiLoading ? (
                      <TyreLoader label="Evaluating telemetry & engineering trade-offs..." />
                    ) : (
                      <div className="compare-verdict-markdown">
                        <ReactMarkdown>{aiVerdict}</ReactMarkdown>
                      </div>
                    )}
                  </GlassCard>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Compare;
