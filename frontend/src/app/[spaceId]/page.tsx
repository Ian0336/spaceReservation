"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import DaySelector from "../_components/DaySelector";
import HourSlots from "../_components/HourSlots";
import { spacesAPI, slotsAPI, reservationsAPI, usersAPI, type TimeSlotWithDetails, type Space } from "@/lib/api";
import { toISODate } from "@/lib/utils";


function formatDateHeading(date: Date): string {
  return new Intl.DateTimeFormat("zh-TW", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export default function Home({ params }: { params: { spaceId: string } }) {
  const [mounted, setMounted] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedHours, setSelectedHours] = useState<number[]>([]);
  const [reservedHours, setReservedHours] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [dayOpen, setDayOpen] = useState(true);

  const { spaceId } = params;

  const spaceIdNumber = useMemo(() => {
    const parsed = Number(spaceId);
    return Number.isFinite(parsed) ? parsed : NaN;
  }, [spaceId]);
  const isSpaceIdValid = Number.isFinite(spaceIdNumber);
  const [spaceInfo, setSpaceInfo] = useState<Space | null>(null);
  const [spaceLoading, setSpaceLoading] = useState(true);
  const [spaceError, setSpaceError] = useState<string | null>(null);

  // Load slots for selected date
  const loadSlots = useCallback(async (date: Date) => {
    if (!isSpaceIdValid) {
      setSlotError("Invalid spaceId");
      setDayOpen(false);
      setReservedHours([]);
      return;
    }

    const dateYmd = toISODate(date);
    setLoading(true);
    setSlotError(null);
    
    try {
      const slots = await slotsAPI.list({
        space_id: spaceIdNumber,
        date_ymd: dateYmd,
      });

      const slotList = slots as TimeSlotWithDetails[];
      const hasSlots = slotList.length > 0;
      setDayOpen(hasSlots);

      if (!hasSlots) {
        setReservedHours([]);
        setSelectedHours([]);
        return;
      }

      // Filter out reserved hours
      const reserved = slotList
        .filter(slot => slot.status === "reserved" || slot.status === "blocked")
        .map(slot => slot.hour_0_23);

      setReservedHours(reserved);
    } catch (err: unknown) {
      console.error('Failed to load slots:', err);
      setSlotError((err as Error).message || 'Failed to load available slots');
      setReservedHours([]);
    } finally {
      setLoading(false);
    }
  }, [isSpaceIdValid, spaceIdNumber]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isSpaceIdValid) {
      setSpaceError("Invalid spaceId");
      setSlotError("Invalid spaceId");
      setReservedHours([]);
      setSpaceInfo(null);
      setSpaceLoading(false);
      setDayOpen(false);
    }
  }, [mounted, isSpaceIdValid]);

  useEffect(() => {
    if (!mounted || !isSpaceIdValid) {
      return;
    }

    let cancelled = false;
    setSpaceLoading(true);
    setSpaceError(null);

    const fetchSpace = async () => {
      try {
        const info = await spacesAPI.get(spaceIdNumber);
        if (!cancelled) {
          setSpaceInfo(info);
        }
      } catch (err) {
        console.error('Failed to load space:', err);
        if (!cancelled) {
          setSpaceInfo(null);
          setSpaceError((err as Error).message || "無法載入空間資訊");
        }
      } finally {
        if (!cancelled) {
          setSpaceLoading(false);
        }
      }
    };

    fetchSpace();

    return () => {
      cancelled = true;
    };
  }, [mounted, isSpaceIdValid, spaceIdNumber]);

  useEffect(() => {
    if (mounted && isSpaceIdValid) {
      loadSlots(selectedDate);
    }
  }, [selectedDate, mounted, isSpaceIdValid, loadSlots]);

  if (!mounted) {
    return <div>Loading...</div>;
  }

  const errorMessages = Array.from(
    new Set(
      [spaceError, slotError].filter((message): message is string => Boolean(message)),
    ),
  );

  const toggleHour = (hour: number) => {
    setSelectedHours((prev) =>
      prev.includes(hour) ? prev.filter((h) => h !== hour) : [...prev, hour].sort((a, b) => a - b)
    );
  };

  const onSelectDay = (date: Date) => {
    setSelectedDate(date);
    setSelectedHours([]);
  };

  const clearSelection = () => setSelectedHours([]);

  const handleReserve = async () => {
    if (selectedHours.length === 0 || !isSpaceIdValid || !dayOpen) return;
    
    setCreating(true);
    setSlotError(null);

    try {
      // Create a default user for demo purposes
      // In production, you'd use authenticated user
      const users = await usersAPI.list({ email: "demo@example.com" });
      let userId: number;

      if (users.length > 0) {
        userId = users[0].id;
      } else {
        // Create demo user
        const user = await usersAPI.create({
          name: "Demo User",
          email: "demo@example.com",
          phone: "+886912345678",
        });
        userId = user.id;
      }

      // Create reservation
      await reservationsAPI.create({
        space_id: spaceIdNumber,
        user_id: userId,
        date_ymd: toISODate(selectedDate),
        hours: selectedHours,
        notes: "Web reservation",
      });

      // Success! Reload slots and clear selection
      await loadSlots(selectedDate);
      setSelectedHours([]);
      alert(`成功預約 ${selectedHours.length} 個時段！`);
    } catch (err: unknown) {
      setSlotError((err as Error).message || 'Failed to create reservation');
      alert(`預約失敗: ${(err as Error).message || 'Unknown error'}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-col bg-background text-foreground h-full">
      <header className="sticky top-0 z-10 backdrop-blur border-b border-border px-4 py-3 bg-background/90">
        <h1 className="text-base font-semibold">
          {spaceInfo?.name ??
            (spaceLoading ? "載入空間中..." : "Space Reservation")}
        </h1>
        <p className="text-sm opacity-70">{formatDateHeading(selectedDate)}</p>
        {spaceInfo && (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-70">
            <span>時區：{spaceInfo.timezone}</span>
            {spaceInfo.address && <span>地址：{spaceInfo.address}</span>}
            {spaceInfo.capacity ? (
              <span>容納人數：{spaceInfo.capacity} 人</span>
            ) : null}
          </div>
        )}
      </header>

      <main className="flex-1">
        {errorMessages.map((message, idx) => (
          <div
            key={`${message}-${idx}`}
            className={`mx-4 ${idx === 0 ? "mt-4" : "mt-2"} rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive`}
          >
            {message}
          </div>
        ))}

        <section className="pt-2">
          <DaySelector selectedDate={selectedDate} onSelect={onSelectDay} />
        </section>

        <section>
          {loading ? (
            <div className="text-center text-sm opacity-60 py-8">Loading slots...</div>
          ) : dayOpen ? (
            <HourSlots
              selectedDate={selectedDate}
              reservedHours={reservedHours}
              selectedHours={selectedHours}
              onToggle={toggleHour}
            />
          ) : (
            <div className="text-center text-sm opacity-60 py-12">
              該日期尚未開放預約。
            </div>
          )}
        </section>
      </main>

      <div className="sticky bottom-0 z-10 backdrop-blur border-t border-border p-3 bg-background/90">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            {selectedHours.length > 0 ? (
              <span>
                Selected {selectedHours.length} hour{selectedHours.length > 1 ? "s" : ""}
              </span>
            ) : (
              <span className="opacity-60">
                {dayOpen ? "Select one or more hours" : "該日期尚未開放預約"}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              className="px-3 py-2 text-sm rounded border border-border disabled:opacity-50"
              onClick={clearSelection}
              disabled={selectedHours.length === 0 || creating || !isSpaceIdValid || !dayOpen}
            >
              Clear
            </button>
            <button
              className="px-4 py-2 text-sm rounded bg-primary text-primary-foreground disabled:opacity-50"
              disabled={selectedHours.length === 0 || creating || !isSpaceIdValid || !dayOpen}
              onClick={handleReserve}
            >
              {creating ? "Reserving..." : "Reserve"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
