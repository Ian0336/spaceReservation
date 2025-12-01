"use client";

import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { spacesAPI } from "@/lib/api";
import { Space } from "@/lib/type";
import { useLiff } from "@/store/LiffContext";
import LoadingOverlay from "./_components/Loading";
import LoadingButton from "./_components/LoadingButton";
import { useRouter } from "next/navigation";
export default function Home() {
  const router = useRouter();
  const { loading: liffLoading, userId } = useLiff();
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!liffLoading && userId) {
      let cancelled = false;

      const loadSpaces = async () => {
        setLoading(true);

        try {
          const data = await spacesAPI.list(true);
          if (!cancelled) {
            setSpaces(data);
          }
        } catch (err) {
          if (!cancelled) {
            toast.error((err as Error).message || "無法載入空間資料");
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
    }
  }, [liffLoading, userId]);

  // return (
  //   <div className="flex flex-col bg-background text-foreground min-h-screen">
  //     <LoadingOverlay />
  //   </div>
  // );

  return (
    <div className="flex flex-col bg-background text-foreground min-h-screen">
      <header className="sticky top-0 z-10 backdrop-blur border-b border-border px-4 py-4 bg-background/90">
        <h1 className="text-lg font-semibold">Space Reservation</h1>
        <p className="text-sm opacity-70 mt-1">
          選擇適合的空間大小，並查看可使用時段。
        </p>
      </header>

      <main className="flex-1 px-4 py-6">
        {loading ? (
          <LoadingOverlay />
        ) : spaces.length === 0 ? (
          <div className="text-center text-sm opacity-60 py-16">
            目前沒有可用空間。
          </div>
        ) : (
          <div className="grid gap-4">
            {spaces.map((space) => (
              <div
                key={space.id}
                className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-sm transition hover:border-primary/60 hover:shadow"
              >
                <div className="flex-1 space-y-2">
                  <h2 className="text-base font-semibold">{space.name}</h2>
                  {space.description && (
                    <p className="text-sm font-medium">{space.description}</p>
                  )}
                  {space.size && (
                    <p className="text-sm opacity-70">
                      空間大小：{space.size}
                    </p>
                  )}
                  {space.equipment && (
                    <p className="text-sm opacity-70">
                      設備：{space.equipment}
                    </p>
                  )}
                  {space.address && (
                    <p className="text-sm opacity-70">地址：{space.address}</p>
                  )}
                  {space.capacity && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm opacity-70">
                      <span>容納人數：{space.capacity} 人</span>
                    </div>
                  )}
                </div>
                <div className="mt-4">
                  <LoadingButton
                    onClick={() => router.push(`/${space.id}`)}
                    className="inline-flex w-full justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
                  >
                    查看可預約時段
                  </LoadingButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
