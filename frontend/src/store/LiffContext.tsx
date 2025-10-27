"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import liff, { initLiff } from "@/lib/liff";
import { loginAPI, setAccessToken, usersAPI } from "@/lib/api";
import { User } from "@/lib/type";

interface LiffContextType {
  isLoggedIn: boolean;
  profile: unknown | null;
  loading: boolean;
  token: string | null;
  userId: string | null;
  user: User | null;
  refreshUser: () => Promise<void>;
}

const LiffContext = createContext<LiffContextType>({
  isLoggedIn: false,
  profile: null,
  loading: true,
  token: null,
  userId: null,
  user: null,
  refreshUser: async () => {},
});

export const LiffProvider = ({ children }: { children: React.ReactNode }) => {
  const [profile, setProfile] = useState<unknown | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);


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
          setAccessToken(backendAccessToken);
          setToken(backendAccessToken);
          setUserId(response.user.id);
          setUser(response.user);
          console.log("User:", response.user);
          // Set the backend token for all subsequent API calls
        } catch (error) {
          console.error("Failed to authenticate with backend:", error);
        }
      }
      setLoading(false);
    };
    setup();
  }, []);
  const refreshUser = async () => {
    const response = await usersAPI.me();
    setUser(response);
    setUserId(response.id);
  };

  return (
    <LiffContext.Provider value={{ isLoggedIn, profile, loading, token, userId, user, refreshUser }}>
      {children}
    </LiffContext.Provider>
  );
};

// Hook 給其他組件用
export const useLiff = () => useContext(LiffContext);
