import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/authContext";

const ROUTE_REASONS = {
  "/ai-garage": "Please sign in to access the AI Garage Assistant.",
  "/used-car-advisor": "Please sign in to access the Used Car Buying Advisor.",
  "/favourites": "Please sign in to view and manage your Saved Favourites.",
  "/dashboard": "Please sign in to view your Personal Garage Dashboard.",
};

function ProtectedRoute({ children }) {
  const { user, checkingSession } = useAuth();
  const location = useLocation();

  if (checkingSession) {
    return null;
  }

  if (!user) {
    const reason =
      ROUTE_REASONS[location.pathname] || "Please sign in to access this feature.";
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname + location.search, reason }}
        replace
      />
    );
  }

  return children;
}

export default ProtectedRoute;
