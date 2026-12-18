import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthProvider";
import { useAuth } from "./context/authContext";
import Favourites from "./pages/Favourites";
import Compare from "./pages/Compare";
import Navbar from "./components/Navbar";
import AIGarage from "./pages/AIGarage";
import UsedCarAdvisor from "./pages/UsedCarAdvisor";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import CarDetails from "./pages/CarDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import TyreLoader from "./components/TyreLoader";

function AppShell() {
  const { checkingSession } = useAuth();

  if (checkingSession) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#05060a",
          color: "#fff",
        }}
      >
        <TyreLoader label="Initializing AutoIntel Garage..." />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cars/:slug" element={<CarDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/compare" element={<Compare />} />
        <Route
          path="/favourites"
          element={
            <ProtectedRoute>
              <Favourites />
            </ProtectedRoute>
          }
        />
        <Route
          path="/used-car-advisor"
          element={
            <ProtectedRoute>
              <UsedCarAdvisor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-garage"
          element={
            <ProtectedRoute>
              <AIGarage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

export default App;
