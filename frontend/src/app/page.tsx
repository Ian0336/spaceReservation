"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { spacesAPI, type Space } from "@/lib/api";

export default function Home() {
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadSpaces = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await spacesAPI.list(true);
        if (!cancelled) {
          setSpaces(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError((err as Error).message || "無法載入空間資料");
          setSpaces([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadSpaces();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col bg-background text-foreground min-h-screen">
      <header className="sticky top-0 z-10 backdrop-blur border-b border-border px-4 py-4 bg-background/90">
        <h1 className="text-lg font-semibold">Space Reservation</h1>
        <p className="text-sm opacity-70 mt-1">
          選擇想預約的空間並查看可使用時段。
        </p>
      </header>

      <main className="flex-1 px-4 py-6">
        {error && (
          <div className="mb-4 rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center text-sm opacity-60 py-16">載入空間中...</div>
        ) : spaces.length === 0 ? (
          <div className="text-center text-sm opacity-60 py-16">
            目前沒有可用空間。
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {spaces.map((space) => (
              <div
                key={space.id}
                className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-sm transition hover:border-primary/60 hover:shadow"
              >
                <div className="flex-1 space-y-2">
                  <h2 className="text-base font-semibold">{space.name}</h2>
                  {space.address && (
                    <p className="text-sm opacity-70">{space.address}</p>
                  )}
                  {space.capacity && (
                    <p className="text-sm opacity-70">
                      容納人數：{space.capacity} 人
                    </p>
                  )}
                  <p className="text-xs uppercase tracking-wide opacity-60">
                    {space.timezone}
                  </p>
                </div>
                <div className="mt-4">
                  <Link
                    href={`/${space.id}`}
                    className="inline-flex w-full justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
                  >
                    查看可預約時段
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
