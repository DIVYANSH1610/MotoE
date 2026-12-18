import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination } from "swiper/modules";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Zap,
  Gauge,
  TimerReset,
  Scale,
  ArrowRight,
  X,
} from "lucide-react";
import "swiper/css";
import "swiper/css/pagination";

import { getCars } from "../services/api";
import { resolveImageUrl } from "../utils/resolveImageUrl";
import { useAuth } from "../context/authContext";
import CarCard from "../components/CarCard";
import PremiumSectionHeader from "../components/PremiumSectionHeader";
import GalleryLightbox from "../components/GalleryLightbox";
import TyreLoader from "../components/TyreLoader";
import HeroSection from "../components/HeroSection";
import "./Home.css";

function Home() {
  const navigate = useNavigate();
  const { compareSlugs, toggleCompare, clearCompare } = useAuth();

  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("all");
  const [selectedFuel, setSelectedFuel] = useState("all");
  const [sortBy, setSortBy] = useState("default");

  useEffect(() => {
    getCars()
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.cars || [];
        setCars(data);
      })
      .catch((err) => console.error("Failed to fetch cars:", err))
      .finally(() => setLoading(false));
  }, []);

  const brandOptions = useMemo(() => {
    return Array.from(
      new Set(cars.map((c) => c.company).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
  }, [cars]);

  const fuelOptions = useMemo(() => {
    return Array.from(
      new Set(cars.map((c) => c.fuel_type).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
  }, [cars]);

  const filteredCars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = cars.filter((car) => {
      if (selectedBrand !== "all" && car.company !== selectedBrand) {
        return false;
      }
      if (selectedFuel !== "all" && car.fuel_type !== selectedFuel) {
        return false;
      }
      if (!q) return true;
      return (
        String(car.car_name || "").toLowerCase().includes(q) ||
        String(car.company || "").toLowerCase().includes(q) ||
        String(car.engine || "").toLowerCase().includes(q) ||
        String(car.fuel_type || "").toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === "hp_desc") {
      sorted.sort((a, b) => (b.horsepower_num || 0) - (a.horsepower_num || 0));
    } else if (sortBy === "speed_desc") {
      sorted.sort((a, b) => (b.top_speed_num || 0) - (a.top_speed_num || 0));
    } else if (sortBy === "accel_asc") {
      sorted.sort(
        (a, b) => (a.acceleration_num || 999) - (b.acceleration_num || 999)
      );
    } else if (sortBy === "price_asc") {
      sorted.sort(
        (a, b) => (a.price_num || Infinity) - (b.price_num || Infinity)
      );
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => (b.price_num || 0) - (a.price_num || 0));
    }

    return sorted;
  }, [cars, searchQuery, selectedBrand, selectedFuel, sortBy]);

  const performanceLeaders = useMemo(() => {
    if (!cars.length) return { hp: [], speed: [], accel: [] };
    return {
      hp: [...cars]
        .filter((c) => c.horsepower_num)
        .sort((a, b) => b.horsepower_num - a.horsepower_num)
        .slice(0, 3),
      speed: [...cars]
        .filter((c) => c.top_speed_num)
        .sort((a, b) => b.top_speed_num - a.top_speed_num)
        .slice(0, 3),
      accel: [...cars]
        .filter((c) => c.acceleration_num)
        .sort((a, b) => a.acceleration_num - b.acceleration_num)
        .slice(0, 3),
    };
  }, [cars]);

  const compareCars = useMemo(() => {
    return compareSlugs
      .map((slug) => cars.find((c) => c.slug === slug))
      .filter(Boolean);
  }, [compareSlugs, cars]);

  const galleryImages = useMemo(() => {
    return cars
      .flatMap((car) => {
        if (Array.isArray(car.gallery) && car.gallery.length) {
          return car.gallery.map((img) => ({
            src: resolveImageUrl(img),
            label: car.car_name,
          }));
        }

        return car.image
          ? [
              {
                src: resolveImageUrl(car.image),
                label: car.car_name,
              },
            ]
          : [];
      })
      .filter((item) => item.src)
      .slice(0, 24);
  }, [cars]);

  useEffect(() => {
    if (!loading) {
      const savedScroll = sessionStorage.getItem("homeScrollY");
      if (savedScroll) {
        requestAnimationFrame(() => {
          window.scrollTo({
            top: Number(savedScroll),
            behavior: "auto",
          });
          sessionStorage.removeItem("homeScrollY");
        });
      }
    }
  }, [loading]);

  const scrollToSection = (sectionId) => {
    const element = document.querySelector(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedBrand("all");
    setSelectedFuel("all");
    setSortBy("default");
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedBrand !== "all" ||
    selectedFuel !== "all" ||
    sortBy !== "default";

  const openLightbox = useCallback((index) => {
    setCurrentImageIndex(index);
    setLightboxOpen(true);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
  }, []);

  const handleSelectImage = useCallback((index) => {
    setCurrentImageIndex(index);
  }, []);

  return (
    <div className="home-page">
      <div className="home-wrapper">
        <HeroSection onExplore={() => scrollToSection("#explore")} />

        <motion.section
          id="featured"
          className="section-block"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
        >
          <PremiumSectionHeader
            kicker="Curated Selection"
            title="Featured Machines"
            subtitle="Handpicked high-performance and luxury cars."
          />

          {loading ? (
            <TyreLoader label="Loading featured machines..." />
          ) : (
            <div className="car-grid">
              {cars.slice(0, 6).map((car) => (
                <CarCard key={car.slug || car.id} car={car} />
              ))}
            </div>
          )}
        </motion.section>

        <motion.section
          id="explore"
          className="section-block"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.42 }}
        >
          <PremiumSectionHeader
            kicker="Garage Collection"
            title="Explore All Cars"
            subtitle="Search, filter, and sort the complete collection of automotive excellence."
          />

          {!loading && (
            <div className="explore-toolbar">
              <div className="explore-search-box">
                <Search size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search model, brand, engine, or fuel..."
                />
              </div>

              <div className="explore-selects">
                <div className="explore-select-wrap">
                  <SlidersHorizontal size={14} />
                  <select
                    value={selectedBrand}
                    onChange={(e) => setSelectedBrand(e.target.value)}
                    aria-label="Filter by brand"
                  >
                    <option value="all">All Brands</option>
                    {brandOptions.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  className="explore-select"
                  value={selectedFuel}
                  onChange={(e) => setSelectedFuel(e.target.value)}
                  aria-label="Filter by fuel type"
                >
                  <option value="all">All Fuel Types</option>
                  {fuelOptions.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>

                <select
                  className="explore-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort cars"
                >
                  <option value="default">Sort: Featured Order</option>
                  <option value="hp_desc">Highest Horsepower</option>
                  <option value="speed_desc">Highest Top Speed</option>
                  <option value="accel_asc">Fastest 0–100 km/h</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="explore-reset-btn"
                    onClick={resetFilters}
                  >
                    <RotateCcw size={14} />
                    Reset
                  </button>
                )}
              </div>

              <div className="explore-count">
                Showing <strong>{filteredCars.length}</strong> of{" "}
                <strong>{cars.length}</strong> machines
              </div>
            </div>
          )}

          {loading ? (
            <TyreLoader label="Loading garage collection..." />
          ) : filteredCars.length === 0 ? (
            <div className="explore-empty-state">
              <p>No machines match your current filters.</p>
              <button
                type="button"
                className="explore-reset-btn"
                onClick={resetFilters}
              >
                <RotateCcw size={14} />
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="car-grid">
              {filteredCars.map((car) => (
                <CarCard key={car.slug || car.id} car={car} />
              ))}
            </div>
          )}
        </motion.section>

        <motion.section
          id="performance"
          className="section-block"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.44 }}
        >
          <PremiumSectionHeader
            kicker="Telemetry Leaderboard"
            title="Performance Leaders"
            subtitle="Top-ranking machines across peak output, terminal velocity, and 0–100 km/h sprint."
          />

          {!loading && (
            <div className="perf-leader-grid">
              <div className="perf-leader-card">
                <div className="perf-leader-head">
                  <Zap size={18} />
                  <h3>Peak Horsepower</h3>
                </div>
                <div className="perf-leader-list">
                  {performanceLeaders.hp.map((car, idx) => (
                    <button
                      key={car.slug}
                      type="button"
                      className="perf-leader-row"
                      onClick={() => navigate(`/cars/${car.slug}`)}
                    >
                      <span className="perf-rank">0{idx + 1}</span>
                      <div className="perf-car-meta">
                        <strong>{car.car_name}</strong>
                        <span>{car.company}</span>
                      </div>
                      <span className="perf-metric">{car.horsepower}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="perf-leader-card">
                <div className="perf-leader-head">
                  <Gauge size={18} />
                  <h3>Top Speed</h3>
                </div>
                <div className="perf-leader-list">
                  {performanceLeaders.speed.map((car, idx) => (
                    <button
                      key={car.slug}
                      type="button"
                      className="perf-leader-row"
                      onClick={() => navigate(`/cars/${car.slug}`)}
                    >
                      <span className="perf-rank">0{idx + 1}</span>
                      <div className="perf-car-meta">
                        <strong>{car.car_name}</strong>
                        <span>{car.company}</span>
                      </div>
                      <span className="perf-metric">{car.top_speed}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="perf-leader-card">
                <div className="perf-leader-head">
                  <TimerReset size={18} />
                  <h3>Fastest 0–100 km/h</h3>
                </div>
                <div className="perf-leader-list">
                  {performanceLeaders.accel.map((car, idx) => (
                    <button
                      key={car.slug}
                      type="button"
                      className="perf-leader-row"
                      onClick={() => navigate(`/cars/${car.slug}`)}
                    >
                      <span className="perf-rank">0{idx + 1}</span>
                      <div className="perf-car-meta">
                        <strong>{car.car_name}</strong>
                        <span>{car.company}</span>
                      </div>
                      <span className="perf-metric">{car.performance_0_100}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.section>

        <motion.section
          id="gallery"
          className="section-block gallery-section"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.46 }}
        >
          <PremiumSectionHeader
            kicker="Visual Identity"
            title="Visual Gallery"
            subtitle="Tap any image to open it in a premium popup viewer."
          />

          {loading ? (
            <TyreLoader label="Loading gallery..." />
          ) : (
            <>
              <div className="gallery-grid desktop-gallery">
                {galleryImages.map((item, index) => (
                  <motion.button
                    key={`${item.src}-${index}`}
                    type="button"
                    className="gallery-item"
                    whileHover={{ y: -6, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.22 }}
                    onClick={() => openLightbox(index)}
                  >
                    <img
                      src={item.src}
                      alt={item.label}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                    <div className="gallery-item-overlay">
                      <span>{item.label}</span>
                    </div>
                  </motion.button>
                ))}
              </div>

              <div className="mobile-gallery-swiper-wrap">
                <Swiper
                  modules={[Pagination]}
                  slidesPerView={1.08}
                  spaceBetween={14}
                  grabCursor={true}
                  allowTouchMove={true}
                  simulateTouch={true}
                  touchRatio={1}
                  pagination={{ clickable: true }}
                  breakpoints={{
                    0: { slidesPerView: 1.05, spaceBetween: 12 },
                    480: { slidesPerView: 1.15, spaceBetween: 14 },
                    640: { slidesPerView: 1.35, spaceBetween: 14 },
                    768: { slidesPerView: 1.6, spaceBetween: 16 },
                  }}
                  className="mobile-gallery-swiper"
                >
                  {galleryImages.map((item, index) => (
                    <SwiperSlide key={`${item.src}-${index}`}>
                      <div
                        className="mobile-gallery-item"
                        onClick={() => openLightbox(index)}
                      >
                        <img
                          src={item.src}
                          alt={item.label}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                        <div className="gallery-item-overlay">
                          <span>{item.label}</span>
                        </div>
                      </div>
                    </SwiperSlide>
                  ))}
                </Swiper>
              </div>
            </>
          )}
        </motion.section>
      </div>

      {compareCars.length > 0 && (
        <div className="compare-dock">
          <div className="compare-dock-inner">
            <div className="compare-dock-left">
              <Scale size={18} />
              <span>Compare Tray ({compareCars.length}/3):</span>
              <div className="compare-dock-pills">
                {compareCars.map((c) => (
                  <span key={c.slug} className="compare-dock-pill">
                    {c.car_name}
                    <button
                      type="button"
                      aria-label={`Remove ${c.car_name}`}
                      onClick={() => toggleCompare(c.slug)}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="compare-dock-actions">
              <button
                type="button"
                className="compare-dock-clear"
                onClick={clearCompare}
              >
                Clear
              </button>
              <button
                type="button"
                className="compare-dock-go"
                onClick={() => navigate("/compare")}
              >
                Compare Now
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {lightboxOpen && galleryImages.length > 0 && (
        <GalleryLightbox
          images={galleryImages.map((item) => item.src)}
          currentIndex={currentImageIndex}
          onClose={closeLightbox}
          onSelect={handleSelectImage}
          carName={galleryImages[currentImageIndex]?.label || "Garage Gallery"}
        />
      )}
    </div>
  );
}

export default Home;
