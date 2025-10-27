"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import liff, { initLiff } from "@/lib/liff";
import { setAccessToken, loginAPI } from "@/lib/api";

interface LiffContextType {
  isLoggedIn: boolean;
  profile: unknown | null;
  loading: boolean;
  token: string | null;
  backendToken: string | null;
}

const LiffContext = createContext<LiffContextType>({
  isLoggedIn: false,
  profile: null,
  loading: true,
  token: null,
  backendToken: null,
});

export const LiffProvider = ({ children }: { children: React.ReactNode }) => {
  const [profile, setProfile] = useState<unknown | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [backendToken, setBackendToken] = useState<string | null>(null);

  useEffect(() => {
    const setup = async () => {
      const lineToken = await initLiff();
      if (liff.isLoggedIn() && lineToken) {
        setToken(lineToken);
        const p = await liff.getProfile();
        setProfile(p);
        setIsLoggedIn(true);
        console.log("LINE Token:", lineToken);

        // Login to backend with LINE token to get backend access token
        try {
          const response = await loginAPI.login(lineToken);
          const backendAccessToken = response.token;
          setBackendToken(backendAccessToken);
          
          // Set the backend token for all subsequent API calls
          setAccessToken(backendAccessToken);
          console.log("Backend authenticated successfully");
          console.log("User:", response.user);
          console.log("Backend token:", backendAccessToken);
        } catch (error) {
          console.error("Failed to authenticate with backend:", error);
        }
      }
      setLoading(false);
    };
    setup();
  }, []);

  return (
    <LiffContext.Provider value={{ isLoggedIn, profile, loading, token, backendToken }}>
      {children}
    </LiffContext.Provider>
  );
};

// Hook 給其他組件用
export const useLiff = () => useContext(LiffContext);
