import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  CalendarDays,
  Clock3,
  Heart,
  BadgeCheck,
  CarFront,
  GitCompareArrows,
  Sparkles,
  Activity,
  Bot,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { getDashboard } from "../services/authApi";
import { deleteComparison } from "../services/api";
import { resolveImageUrl } from "../utils/resolveImageUrl";
import TyreLoader from "../components/TyreLoader";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  const loadDashboard = useCallback(() => {
    getDashboard()
      .then((res) => setData(res.data))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDeleteComparison = async (id) => {
    try {
      await deleteComparison(id);
      loadDashboard();
    } catch (err) {
      console.error("Failed to remove comparison:", err);
    }
  };

  if (!data) {
    return (
      <div className="dashboard-loading">
        <TyreLoader label="Loading dashboard..." />
      </div>
    );
  }

  const user = data.user;
  const firstLetter = user?.username ? user.username.charAt(0).toUpperCase() : "U";
  const favoriteCars = data.favorite_cars || [];
  const savedComparisons = data.saved_comparisons || [];
  const activityFeed = data.activity_feed || [];

  return (
    <div className="dashboard-page">
      <div className="dashboard-bg dashboard-bg-1"></div>
      <div className="dashboard-bg dashboard-bg-2"></div>
      <div className="dashboard-bg dashboard-bg-3"></div>

      <div className="dashboard-wrapper">
        <section className="dashboard-hero">
          <div className="dashboard-avatar-wrap">
            <div className="dashboard-avatar">{firstLetter}</div>
            <div className="dashboard-avatar-ring"></div>
          </div>

          <div className="dashboard-hero-text">
            <p className="dashboard-label">Race Garage Profile Console</p>
            <h1>Welcome back, {user.username}</h1>
            <p>
              Manage your identity, review your real-time garage activity, saved
              machines, and comparisons from one unified dashboard.
            </p>

            <div className="dashboard-hero-badges">
              <span>Premium Garage Access</span>
              <span>Secure Session Active</span>
              <span>Live Telemetry Synced</span>
            </div>
          </div>
        </section>

        <section className="dashboard-overview-strip">
          <div className="dashboard-overview-card">
            <Heart size={18} />
            <div>
              <span>Saved Cars</span>
              <strong>{data.stats.saved_cars}</strong>
            </div>
          </div>

          <div className="dashboard-overview-card">
            <BadgeCheck size={18} />
            <div>
              <span>Favorite Brands</span>
              <strong>{data.stats.favorite_brands}</strong>
            </div>
          </div>

          <div className="dashboard-overview-card">
            <Bot size={18} />
            <div>
              <span>AI Queries</span>
              <strong>{data.stats.ai_queries ?? 0}</strong>
            </div>
          </div>

          <div className="dashboard-overview-card">
            <GitCompareArrows size={18} />
            <div>
              <span>Comparisons</span>
              <strong>{data.stats.comparisons}</strong>
            </div>
          </div>
        </section>

        <section className="dashboard-grid">
          <div className="dashboard-card">
            <div className="dashboard-card-head">
              <h2>
                <User size={18} />
                Account Info
              </h2>
            </div>

            <div className="dashboard-info-list">
              <div className="dashboard-info-row">
                <span>
                  <User size={15} />
                  Username
                </span>
                <strong>{user.username}</strong>
              </div>

              <div className="dashboard-info-row">
                <span>
                  <Mail size={15} />
                  Email
                </span>
                <strong>{user.email}</strong>
              </div>

              <div className="dashboard-info-row">
                <span>
                  <CalendarDays size={15} />
                  Date Joined
                </span>
                <strong>{new Date(user.date_joined).toLocaleString()}</strong>
              </div>

              <div className="dashboard-info-row">
                <span>
                  <Clock3 size={15} />
                  Last Login
                </span>
                <strong>
                  {user.last_login ? new Date(user.last_login).toLocaleString() : "N/A"}
                </strong>
              </div>
            </div>
          </div>

          <div className="dashboard-card">
            <div className="dashboard-card-head">
              <h2>
                <Sparkles size={18} />
                Garage Shortcuts
              </h2>
            </div>

            <div className="dashboard-stats-grid">
              <Link to="/favourites" className="dashboard-stat-box dashboard-stat-link">
                <span>Saved Favourites</span>
                <strong>{data.stats.saved_cars}</strong>
              </Link>
              <Link to="/compare" className="dashboard-stat-box dashboard-stat-link">
                <span>Saved Comparisons</span>
                <strong>{data.stats.comparisons}</strong>
              </Link>
              <Link to="/ai-garage" className="dashboard-stat-box dashboard-stat-link">
                <span>AI Garage Console</span>
                <strong>Ask AI →</strong>
              </Link>
              <Link to="/used-car-advisor" className="dashboard-stat-box dashboard-stat-link">
                <span>Used Car Advisor</span>
                <strong>Evaluate →</strong>
              </Link>
            </div>
          </div>

          {favoriteCars.length > 0 && (
            <div className="dashboard-card dashboard-card-full">
              <div className="dashboard-card-head dashboard-card-head--split">
                <h2>
                  <CarFront size={18} />
                  Your Saved Machines
                </h2>
                <Link to="/favourites" className="dashboard-view-all">
                  View all <ArrowRight size={14} />
                </Link>
              </div>

              <div className="dashboard-fav-grid">
                {favoriteCars.map((car) => (
                  <Link
                    key={car.slug}
                    to={`/cars/${car.slug}`}
                    className="dashboard-fav-item"
                  >
                    <img src={resolveImageUrl(car.image)} alt={car.car_name} />
                    <div>
                      <span className="dashboard-fav-brand">{car.company}</span>
                      <strong>{car.car_name}</strong>
                      <span className="dashboard-fav-spec">
                        {car.horsepower} • {car.price}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {savedComparisons.length > 0 && (
            <div className="dashboard-card dashboard-card-full">
              <div className="dashboard-card-head">
                <h2>
                  <GitCompareArrows size={18} />
                  Saved Comparisons
                </h2>
              </div>

              <div className="dashboard-compare-list">
                {savedComparisons.map((cmp) => (
                  <div key={cmp.id} className="dashboard-compare-row">
                    <div>
                      <strong>{cmp.title}</strong>
                      <span>
                        {new Date(cmp.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="dashboard-compare-actions">
                      <button
                        type="button"
                        className="dashboard-open-cmp"
                        onClick={() =>
                          navigate(`/compare?cars=${(cmp.car_slugs || []).join(",")}`)
                        }
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        className="dashboard-del-cmp"
                        onClick={() => handleDeleteComparison(cmp.id)}
                        title="Delete comparison"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="dashboard-card dashboard-card-full">
            <div className="dashboard-card-head">
              <h2>
                <Activity size={18} />
                Recent Activity
              </h2>
            </div>

            {activityFeed.length ? (
              <ul className="dashboard-activity-list">
                {activityFeed.map((item) => (
                  <li key={item.id} className="dashboard-activity-row">
                    <span>{item.title}</span>
                    <small>{new Date(item.created_at).toLocaleString()}</small>
                  </li>
                ))}
              </ul>
            ) : data.recent_activity?.length ? (
              <ul className="dashboard-activity-list">
                {data.recent_activity.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <div className="dashboard-empty-state">
                <p>No recent activity available yet.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default Dashboard;
