import axios from "axios";
import { CARS_API_BASE } from "../config/env";
import { getCsrf } from "./authApi";

const api = axios.create({
  baseURL: `${CARS_API_BASE}/`,
  withCredentials: true,
});

api.interceptors.request.use(async (config) => {
  const mutatingMethods = ["post", "put", "patch", "delete"];
  if (mutatingMethods.includes(config.method?.toLowerCase())) {
    try {
      const csrfToken = await getCsrf();
      if (csrfToken) {
        config.headers["X-CSRFToken"] = csrfToken;
      }
    } catch (err) {
      console.warn("Could not fetch CSRF token:", err.message);
    }
  }
  return config;
});

export default api;

export const getCars = (params = {}) => api.get("", { params });
export const getCarBySlug = (slug) => api.get(`${slug}/`);

export const getComparisons = () => api.get("comparisons/");
export const saveComparison = (payload) => api.post("comparisons/", payload);
export const deleteComparison = (id) => api.delete(`comparisons/${id}/`);
