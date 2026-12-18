import { BACKEND_ROOT } from "../config/env";

const USE_LOCAL_MEDIA = import.meta.env.VITE_USE_LOCAL_MEDIA === "true";

export function resolveImageUrl(imagePath) {
  if (!imagePath) return "";

  if (
    USE_LOCAL_MEDIA &&
    imagePath.startsWith("https://motoe.onrender.com/media/")
  ) {
    return imagePath.replace("https://motoe.onrender.com", BACKEND_ROOT);
  }

  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://") ||
    imagePath.startsWith("data:")
  ) {
    return imagePath;
  }

  const cleanedPath = imagePath.replace(/\\/g, "/").replace(/^\/+/, "");

  if (!BACKEND_ROOT) return "";

  if (cleanedPath.startsWith("media/")) {
    return `${BACKEND_ROOT}/${cleanedPath}`;
  }

  if (cleanedPath.startsWith("data/images/")) {
    return `${BACKEND_ROOT}/media/images/${cleanedPath.slice("data/images/".length)}`;
  }

  if (
    cleanedPath.endsWith(".png") ||
    cleanedPath.endsWith(".jpg") ||
    cleanedPath.endsWith(".jpeg") ||
    cleanedPath.endsWith(".webp") ||
    cleanedPath.endsWith(".avif")
  ) {
    return `${BACKEND_ROOT}/media/${cleanedPath}`;
  }

  return `${BACKEND_ROOT}/${cleanedPath}`;
}
