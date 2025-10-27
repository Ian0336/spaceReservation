"use client";
import liff from "@line/liff";

export async function initLiff() {
  try {
    await liff.init({ liffId: process.env.NEXT_PUBLIC_LIFF_ID! });

    if (!liff.isLoggedIn()) {
      liff.login({ redirectUri: window.location.href });
    } else {
      const profile = await liff.getProfile();
      console.log("User profile:", profile);

      const token = liff.getAccessToken();
      if (!token) {
        throw new Error("Login failed");
      }
      
      return token;
    }
  } catch (err) {
    console.error("LIFF init failed", err);
  }
}

export default liff;
