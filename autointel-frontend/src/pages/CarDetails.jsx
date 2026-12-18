import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import {
  Bot,
  Send,
  X,
  Zap,
  Gauge,
  Timer,
  Fuel,
  Layers,
  Sparkles,
  Factory,
  ShieldCheck,
  Trophy,
  Cpu,
  User,
  Scale,
  Check,
  ExternalLink,
} from "lucide-react";

import CarDetailsGallery from "../components/CarDetailsGallery";
import FavouriteButton from "../components/FavouriteButton";
import GalleryLightbox from "../components/GalleryLightbox";
import TyreLoader from "../components/TyreLoader";
import { getCarBySlug } from "../services/api";
import { askGarageAI } from "../services/aiApi";
import { resolveImageUrl } from "../utils/resolveImageUrl";
import { useAuth } from "../context/authContext";
import "./CarDetails.css";

function CarDetails() {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { user, compareSlugs, toggleCompare } = useAuth();

  const [car, setCar] = useState(null);
  const [loading, setLoading] = useState(true);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const [showAI, setShowAI] = useState(false);
  const [question, setQuestion] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

  const chatEndRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setChatMessages([]);

    getCarBySlug(slug)
      .then((res) => {
        if (active) setCar(res.data);
      })
      .catch((err) => {
        console.error("Failed to fetch car details:", err);
        if (active) setCar(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (showAI || lightboxOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [showAI, lightboxOpen]);

  useEffect(() => {
    if (showAI) {
      requestAnimationFrame(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
      });
    }
  }, [chatMessages, aiLoading, showAI]);

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  const galleryImages = useMemo(() => {
    if (Array.isArray(car?.gallery) && car.gallery.length > 0) {
      return car.gallery.map(resolveImageUrl);
    }
    if (car?.image) return [resolveImageUrl(car.image)];
    return [];
  }, [car]);

  const openLightbox = useCallback((index) => {
    setCurrentImageIndex(index);
    setLightboxOpen(true);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
  }, []);

  const handleAskAI = async (presetQuestion = "") => {
    const finalQuestion = (presetQuestion || question).trim();
    if (!finalQuestion || !car?.slug || aiLoading) return;

    const historyPayload = chatMessages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const userMessage = {
      id: Date.now(),
      role: "user",
      content: finalQuestion,
    };

    setChatMessages((prev) => [...prev, userMessage]);
    setQuestion("");

    try {
      setAiLoading(true);
      const res = await askGarageAI({
        question: finalQuestion,
        context_car_slug: car.slug,
        history: historyPayload,
      });

      const assistantMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: res.data.answer || "No response received.",
      };

      setChatMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      console.error("AI request failed:", err.response?.data || err);

      let message = "Something went wrong while contacting the AI assistant.";
      const status = err.response?.status;
      const detail = err.response?.data?.detail;

      if (
        status === 401 ||
        status === 403 ||
        detail === "Authentication credentials were not provided."
      ) {
        message = "Please login first to use the AI assistant.";
      } else {
        message =
          err.response?.data?.error ||
          err.response?.data?.detail ||
          message;
      }

      setChatMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 2,
          role: "assistant",
          content: message,
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleChatKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAskAI();
    }
  };

  const quickPrompts = [
    `What makes ${car?.car_name || "this car"} special?`,
    `Is ${car?.car_name || "this car"} practical for daily use?`,
    `How reliable is ${car?.car_name || "this car"}?`,
    `Explain the engine character of ${car?.car_name || "this car"}.`,
  ];

  const getOverviewText = (c) => {
    const wikiOverview = c?.wiki_details?.sections?.overview;
    if (wikiOverview && c?.wiki_details?.fetched) {
      return wikiOverview;
    }
    return [
      `${c.car_name} from ${c.company} delivers ${c.horsepower || "strong output"} with a ${c.engine || "performance"} powertrain and a claimed top speed of ${c.top_speed || "high velocity"}.`,
      `Built around presence, engineering poise, and enthusiast engagement.`,
    ].join(" ");
  };

  const getStoryText = (c) => {
    if (c?.story) return c.story;
    return `${c.car_name} stands as a statement machine in the ${c.company} lineup, balancing performance ambition with signature brand character.`;
  };

  const getDesignText = (c) => {
    if (c?.design_notes) return c.design_notes;
    return `The visual language of ${c.car_name} balances aerodynamic efficiency, cooling, and road presence.`;
  };

  const getHeritageText = (c) => {
    const wikiHistory = c?.wiki_details?.sections?.history;
    if (wikiHistory) return wikiHistory;
    const mfr = c?.manufacturer_details;
    if (mfr?.manufacturer) {
      return `Engineered by ${mfr.manufacturer}${mfr.country_of_origin ? ` in ${mfr.country_of_origin}` : ""}${mfr.division ? ` (${mfr.division})` : ""}.`;
    }
    return `${c.car_name} reflects ${c.company}'s engineering priorities and design heritage.`;
  };

  const getEngineeringText = (c) => {
    const wikiPerf = c?.wiki_details?.sections?.performance;
    const extraCapacity = c?.cc_battery_capacity ? ` (${c.cc_battery_capacity})` : "";
    if (wikiPerf) {
      return `${wikiPerf} Powertrain configuration: ${c.engine || "N/A"}${extraCapacity}, accelerating 0–100 km/h in ${c.performance_0_100 || "N/A"}.`;
    }
    return `Powered by a ${c.engine || "performance"}${extraCapacity} unit producing ${c.horsepower || "N/A"} and ${c.torque || "N/A"}, reaching 0–100 km/h in ${c.performance_0_100 || "N/A"}.`;
  };

  const getExtraText = (c) => {
    const wikiExtra = c?.wiki_details?.sections?.extra;
    if (wikiExtra) return wikiExtra;
    return `Positioned at ${c.price || "N/A"} with a ${c.seats || "N/A"}-seat layout and ${c.fuel_type || "performance"} powertrain.`;
  };

  const getFunFacts = (c) => {
    const facts = Array.isArray(c?.fun_facts) ? c.fun_facts : [];
    if (facts.length) return facts;
    return [
      `${c?.car_name || "This car"} combines strong visual identity with enthusiast-focused performance.`,
      `${c?.horsepower || "Its output"} and ${c?.top_speed || "its speed potential"} make it a standout in the collection.`,
    ];
  };

  if (loading) {
    return (
      <div className="car-details-loading">
        <TyreLoader label="Loading car details..." size="large" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="car-details-loading">
        <div className="garage-no-gallery">Car not found.</div>
      </div>
    );
  }

  const isCompared = compareSlugs.includes(car.slug);
  const overviewText = getOverviewText(car);
  const storyText = getStoryText(car);
  const designText = getDesignText(car);
  const historyText = getHeritageText(car);
  const engineeringText = getEngineeringText(car);
  const extraText = getExtraText(car);
  const funFacts = getFunFacts(car);
  const mfr = car.manufacturer_details || {};

  return (
    <div className="car-details-page">
      <div className="bg-orb orb-1"></div>
      <div className="bg-orb orb-2"></div>
      <div className="bg-orb orb-3"></div>

      <div className="car-details-wrapper">
        <button type="button" className="garage-back-btn" onClick={handleGoBack}>
          ← Back to Garage
        </button>

        <motion.section
          className="garage-hero-card"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="garage-hero-media">
            <div className="garage-hero-glow"></div>
            <img
              src={galleryImages[0] || ""}
              alt={car.car_name}
              className="garage-hero-image"
              onClick={() => openLightbox(0)}
            />
          </div>

          <div className="garage-hero-content">
            <div className="garage-top-row">
              <div className="garage-brand-block">
                <p className="garage-brand">
                  {car.company || "Unknown Brand"}
                  {mfr.country_of_origin ? ` • ${mfr.country_of_origin}` : ""}
                </p>
                <h1 className="garage-title-main">{car.car_name || "Unknown Car"}</h1>
              </div>

              <div className="garage-top-actions">
                <FavouriteButton slug={car.slug} />
              </div>
            </div>

            <p className="garage-subtitle">
              {mfr.division ||
                "A racing-garage presentation of design, engineering, and machine character."}
            </p>

            <div className="garage-meta-row">
              <span className="garage-price">{car.price || "N/A"}</span>
              <span className="garage-chip">{car.fuel_type || "Unknown Fuel"}</span>
              <span className="garage-chip">{car.seats || "N/A"} Seats</span>
              <span className="garage-chip">
                {car.engine || "N/A"}
                {car.cc_battery_capacity ? ` • ${car.cc_battery_capacity}` : ""}
              </span>
            </div>

            <div className="garage-grid">
              <div className="garage-stat">
                <Zap size={18} />
                <span>Power</span>
                <strong>{car.horsepower || "N/A"}</strong>
              </div>

              <div className="garage-stat">
                <Gauge size={18} />
                <span>Top Speed</span>
                <strong>{car.top_speed || "N/A"}</strong>
              </div>

              <div className="garage-stat">
                <Timer size={18} />
                <span>0–100</span>
                <strong>{car.performance_0_100 || "N/A"}</strong>
              </div>

              <div className="garage-stat">
                <Fuel size={18} />
                <span>Fuel Type</span>
                <strong>{car.fuel_type || "N/A"}</strong>
              </div>

              <div className="garage-stat">
                <Layers size={18} />
                <span>Torque</span>
                <strong>{car.torque || "N/A"}</strong>
              </div>

              <div className="garage-stat">
                <Cpu size={18} />
                <span>Displacement / Pack</span>
                <strong>{car.cc_battery_capacity || car.engine || "N/A"}</strong>
              </div>
            </div>

            <div className="garage-action-row">
              <button
                type="button"
                className="garage-ai-btn"
                onClick={() => {
                  if (!user) {
                    navigate("/login", {
                      state: {
                        from: `/cars/${car.slug}`,
                        reason: `Please sign in to ask AI about ${car.car_name}.`,
                      },
                    });
                    return;
                  }
                  setShowAI(true);
                }}
              >
                <Bot size={18} />
                Ask AI About This Car
              </button>

              <button
                type="button"
                className={`garage-compare-btn ${isCompared ? "is-active" : ""}`}
                onClick={() => toggleCompare(car.slug)}
              >
                {isCompared ? <Check size={17} /> : <Scale size={17} />}
                {isCompared ? "In Compare Tray" : "Add to Compare"}
              </button>

              {isCompared && (
                <button
                  type="button"
                  className="garage-compare-go-btn"
                  onClick={() => navigate("/compare")}
                >
                  Open Compare
                </button>
              )}
            </div>
          </div>
        </motion.section>

        <div className="garage-content-grid">
          <div className="garage-main-column">
            <section className="garage-panel">
              <h2>
                <Sparkles size={18} />
                Overview
              </h2>
              <p>{overviewText}</p>
              {car.wiki_details?.source_url && (
                <a
                  href={car.wiki_details.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="garage-wiki-link"
                >
                  Read full Wikipedia entry <ExternalLink size={14} />
                </a>
              )}
            </section>

            <section className="garage-panel">
              <h2>
                <Factory size={18} />
                Story
              </h2>
              <p>{storyText}</p>
            </section>

            <section className="garage-panel">
              <h2>
                <ShieldCheck size={18} />
                Design Notes
              </h2>
              <p>{designText}</p>
            </section>

            <section className="garage-panel gallery-panel">
              <div className="gallery-header">
                <h2>
                  <Layers size={18} />
                  Image Gallery
                </h2>
                <p>Swipe on mobile or use thumbnails to explore more angles.</p>
              </div>

              <CarDetailsGallery
                images={galleryImages}
                carName={car.car_name}
              />
            </section>
          </div>

          <div className="garage-side-column">
            <section className="garage-panel">
              <h2>
                <Trophy size={18} />
                Heritage & Manufacturer
              </h2>
              <p>{historyText}</p>
            </section>

            <section className="garage-panel">
              <h2>
                <Cpu size={18} />
                Engineering
              </h2>
              <p>{engineeringText}</p>
            </section>

            <section className="garage-panel">
              <h2>
                <User size={18} />
                Ownership & Positioning
              </h2>
              <p>{extraText}</p>
            </section>

            <section className="garage-panel">
              <h2>
                <Sparkles size={18} />
                Quick Facts
              </h2>
              <ul className="fun-facts-list">
                {funFacts.map((fact, index) => (
                  <li key={index}>{fact}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showAI && (
          <motion.div
            className="garage-ai-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="garage-ai-modal"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ duration: 0.22 }}
            >
              <div className="garage-ai-topbar">
                <button
                  type="button"
                  className="garage-ai-back-btn"
                  onClick={() => setShowAI(false)}
                >
                  Back
                </button>

                <h3>AI Garage Assistant — {car.car_name}</h3>

                <button
                  type="button"
                  className="garage-ai-close-btn"
                  onClick={() => setShowAI(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="garage-ai-chat">
                {!chatMessages.length && !aiLoading && (
                  <div className="garage-ai-empty">
                    <div className="garage-ai-empty-icon">
                      <Bot size={22} />
                    </div>
                    <h4>Ask anything about {car.car_name}</h4>
                    <p>
                      Learn about reliability, engineering, practicality,
                      performance, and more.
                    </p>
                  </div>
                )}

                {chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`garage-chat-message ${
                      message.role === "user"
                        ? "garage-chat-message--user"
                        : "garage-chat-message--assistant"
                    }`}
                  >
                    <div className="garage-chat-avatar">
                      {message.role === "user" ? <User size={16} /> : <Bot size={16} />}
                    </div>

                    <div
                      className={`garage-chat-bubble ${
                        message.role === "user"
                          ? "garage-chat-bubble--user"
                          : "garage-chat-bubble--assistant"
                      }`}
                    >
                      {message.role === "user" ? (
                        message.content
                      ) : (
                        <div className="garage-chat-markdown">
                          <ReactMarkdown>{message.content}</ReactMarkdown>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {aiLoading && (
                  <div className="garage-chat-message garage-chat-message--assistant">
                    <div className="garage-chat-avatar">
                      <Bot size={16} />
                    </div>
                    <div className="garage-chat-bubble garage-chat-bubble--assistant garage-chat-thinking">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef}></div>
              </div>

              <div className="garage-ai-quick-prompts">
                {quickPrompts.map((item, index) => (
                  <button
                    key={index}
                    type="button"
                    className="garage-ai-chip"
                    onClick={() => handleAskAI(item)}
                    disabled={aiLoading}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="garage-ai-inputbar">
                <textarea
                  placeholder="Ask anything about this car... (Enter to send)"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={handleChatKeyDown}
                />

                <button type="button" onClick={() => handleAskAI()} disabled={aiLoading}>
                  <Send size={16} />
                  {aiLoading ? "Thinking..." : "Send to AI"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {lightboxOpen && galleryImages.length > 0 && (
          <GalleryLightbox
            images={galleryImages}
            currentIndex={currentImageIndex}
            onClose={closeLightbox}
            onSelect={setCurrentImageIndex}
            carName={car?.car_name}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default CarDetails;
