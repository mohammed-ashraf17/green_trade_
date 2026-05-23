import React, { createContext, useContext, useState, useEffect } from "react";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user,  setUser]  = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("gt_user");
    const token  = localStorage.getItem("gt_token");
    if (stored && token) {
      try { setUser(JSON.parse(stored)); } catch {}
    }
    setReady(true);
  }, []);

  const login = (userData, token, refresh, prefix) => {
    localStorage.setItem("gt_user",    JSON.stringify(userData));
    localStorage.setItem("gt_token",   token);
    localStorage.setItem("gt_refresh", refresh || "");
    localStorage.setItem("gt_prefix",  prefix  || "User");
    setUser(userData);
  };

  const logout = () => {
    ["gt_user","gt_token","gt_refresh","gt_prefix"].forEach(k => localStorage.removeItem(k));
    setUser(null);
  };

  const updateUser = (updated) => {
    setUser(updated);
    localStorage.setItem("gt_user", JSON.stringify(updated));
  };

  return (
    <AuthCtx.Provider value={{ user, isAuth: !!user, ready, login, logout, updateUser }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
