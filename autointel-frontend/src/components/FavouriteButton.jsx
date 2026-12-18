import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";

function FavouriteButton({ slug }) {
  const { user, favoriteSlugs, toggleFavorite } = useAuth();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isFavourited = Boolean(slug && favoriteSlugs.has(slug));

  const handleToggleFavourite = async (e) => {
    e.stopPropagation();
    e.preventDefault();

    if (!slug || loading) return;

    if (!user) {
      navigate("/login", {
        state: {
          from: location.pathname + location.search,
          reason: "Please sign in to save cars to your Favourites.",
        },
      });
      return;
    }

    try {
      setLoading(true);
      await toggleFavorite(slug);
    } catch (error) {
      console.error("Favourite toggle failed:", error.response?.data || error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggleFavourite}
      disabled={loading}
      className="race-fav-btn"
      title={
        !user
          ? "Login to save favourites"
          : isFavourited
          ? "Remove from favourites"
          : "Add to favourites"
      }
      aria-label={isFavourited ? "Remove from favourites" : "Add to favourites"}
    >
      {loading ? "..." : isFavourited ? "❤️" : "🤍"}
    </button>
  );
}

export default FavouriteButton;
