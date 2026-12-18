import { useCallback, useEffect, useState } from "react";
import { getSession, logoutUser } from "../services/authApi";
import {
  addFavourite,
  getFavourites,
  removeFavourite,
} from "../services/favouriteApi";
import { AuthContext } from "./authContext";

const COMPARE_STORAGE_KEY = "autointel_compare_slugs";

function readStoredCompareSlugs() {
  try {
    const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [favoriteSlugs, setFavoriteSlugs] = useState(() => new Set());
  const [compareSlugs, setCompareSlugs] = useState(readStoredCompareSlugs);

  const loadFavorites = useCallback(async () => {
    try {
      const res = await getFavourites();
      const rows = Array.isArray(res.data) ? res.data : [];
      setFavoriteSlugs(new Set(rows.map((item) => item.car_slug).filter(Boolean)));
    } catch {
      setFavoriteSlugs(new Set());
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await getSession();
      if (res.data?.authenticated && res.data?.user) {
        setUser(res.data.user);
        await loadFavorites();
        return res.data.user;
      }
      setUser(null);
      setFavoriteSlugs(new Set());
      return null;
    } catch {
      setUser(null);
      setFavoriteSlugs(new Set());
      return null;
    } finally {
      setCheckingSession(false);
    }
  }, [loadFavorites]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareSlugs));
    } catch {
      // ignore storage quota errors
    }
  }, [compareSlugs]);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setFavoriteSlugs(new Set());
    }
  }, []);

  const toggleFavorite = useCallback(
    async (slug) => {
      if (!slug) return { ok: false, reason: "missing-slug" };
      if (!user) return { ok: false, reason: "unauthenticated" };

      const currentlyFavorited = favoriteSlugs.has(slug);
      if (currentlyFavorited) {
        await removeFavourite(slug);
        setFavoriteSlugs((prev) => {
          const next = new Set(prev);
          next.delete(slug);
          return next;
        });
      } else {
        await addFavourite(slug);
        setFavoriteSlugs((prev) => {
          const next = new Set(prev);
          next.add(slug);
          return next;
        });
      }

      window.dispatchEvent(new Event("favourites-updated"));
      return { ok: true, isFavorited: !currentlyFavorited };
    },
    [user, favoriteSlugs]
  );

  const toggleCompare = useCallback((slug) => {
    if (!slug) return { added: false, limitReached: false };
    let result = { added: false, limitReached: false };
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) {
        result = { added: false, limitReached: false };
        return prev.filter((s) => s !== slug);
      }
      if (prev.length >= 3) {
        result = { added: false, limitReached: true };
        return prev;
      }
      result = { added: true, limitReached: false };
      return [...prev, slug];
    });
    return result;
  }, []);

  const clearCompare = useCallback(() => {
    setCompareSlugs([]);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        checkingSession,
        favoriteSlugs,
        compareSlugs,
        setCompareSlugs,
        refreshSession,
        loadFavorites,
        logout,
        toggleFavorite,
        toggleCompare,
        clearCompare,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
