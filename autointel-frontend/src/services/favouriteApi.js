import axios from "axios";
import { CARS_API_BASE } from "../config/env";
import { getCsrf } from "./authApi";

const API = axios.create({
  baseURL: `${CARS_API_BASE}/`,
  withCredentials: true,
});

API.interceptors.request.use(async (config) => {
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

export const getFavourites = async () => API.get("favorites/");
export const getFavouriteStatus = async (carSlug) =>
  API.get(`favorites/status/${carSlug}/`);
export const addFavourite = async (carSlug) =>
  API.post("favorites/", { car_slug: carSlug });
export const removeFavourite = async (carSlug) =>
  API.delete(`favorites/${carSlug}/`);

export default API;
