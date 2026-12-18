import axios from "axios";
import { AI_API_BASE } from "../config/env";
import { getCsrf } from "./authApi";

const AI_API = axios.create({
  baseURL: `${AI_API_BASE}/`,
  withCredentials: true,
});

export const askGarageAI = async (payload) => {
  const csrfToken = await getCsrf();

  return AI_API.post("garage/", payload, {
    withCredentials: true,
    headers: {
      "X-CSRFToken": csrfToken,
    },
  });
};

export const askUsedCarAdvisor = async (payload) => {
  const csrfToken = await getCsrf();

  return AI_API.post("used-car-advisor/", payload, {
    withCredentials: true,
    headers: {
      "X-CSRFToken": csrfToken,
    },
  });
};

export const askCompareAI = async (payload) => {
  const csrfToken = await getCsrf();

  return AI_API.post("compare/", payload, {
    withCredentials: true,
    headers: {
      "X-CSRFToken": csrfToken,
    },
  });
};

export const getUsedCarAdvice = askUsedCarAdvisor;

export default AI_API;
