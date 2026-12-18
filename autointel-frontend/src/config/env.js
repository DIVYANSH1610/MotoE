const DEFAULT_PROD_BACKEND = "https://motoe.onrender.com";
const DEFAULT_DEV_BACKEND = "http://127.0.0.1:8000";

function stripTrailingSlash(url) {
  return String(url || "").replace(/\/+$/, "");
}

const rawApiBase = import.meta.env.VITE_API_BASE_URL;
const rawBackendRoot =
  import.meta.env.VITE_BACKEND_ROOT || import.meta.env.VITE_BACKEND_URL;

export const BACKEND_ROOT = stripTrailingSlash(
  rawBackendRoot ||
    (rawApiBase ? rawApiBase.replace(/\/api\/cars\/?$/, "") : "") ||
    (import.meta.env.DEV ? DEFAULT_DEV_BACKEND : DEFAULT_PROD_BACKEND)
);

export const CARS_API_BASE = stripTrailingSlash(
  rawApiBase || `${BACKEND_ROOT}/api/cars`
);

export const AI_API_BASE = `${BACKEND_ROOT}/api/ai`;
