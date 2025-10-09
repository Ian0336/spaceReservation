"use client";

import React, { useEffect, useMemo, useState } from "react";
import DaySelector from "./components/DaySelector";
import HourSlots from "./components/HourSlots";

function formatDateHeading(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

function getMockReservedHours(date: Date): number[] {
  // Deterministic mock reservations based on day of month
  const seed = date.getDate();
  const reserved: number[] = [];
  for (let h = 0; h < 24; h++) {
    if (((h + seed) % 7 === 0) || ((h * 3 + seed) % 17 === 0)) {
      reserved.push(h);
    }
  }
  return reserved;
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedHours, setSelectedHours] = useState<number[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const reservedHours = useMemo(() => (
    mounted ? getMockReservedHours(selectedDate) : []
  ), [mounted, selectedDate]);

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

  return (
    <div className="flex flex-col bg-background text-foreground h-full">
      <header className="sticky top-0 z-10 backdrop-blur border-b border-border px-4 py-3 bg-background/90">
        <h1 className="text-base font-semibold">Space Reservation</h1>
        <p className="text-sm opacity-70">{mounted ? formatDateHeading(selectedDate) : ""}</p>
      </header>

      <main className="flex-1">
        {mounted ? (
          <>
            <section className="pt-2">
              <DaySelector selectedDate={selectedDate} onSelect={onSelectDay} />
            </section>

            <section>
              <HourSlots
                selectedDate={selectedDate}
                reservedHours={reservedHours}
                selectedHours={selectedHours}
                onToggle={toggleHour}
              />
            </section>
          </>
        ) : (
          <section className="p-4 text-sm opacity-60">Loading…</section>
        )}
      </main>

      

      <div className="sticky bottom-0 z-10 backdrop-blur border-t border-border p-3 bg-background/90">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            {selectedHours.length > 0 ? (
              <span>
                Selected {selectedHours.length} hour{selectedHours.length > 1 ? "s" : ""}
              </span>
            ) : (
              <span className="opacity-60">Select one or more hours</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              className="px-3 py-2 text-sm rounded border border-border"
              onClick={clearSelection}
              disabled={selectedHours.length === 0}
            >
              Clear
            </button>
            <button
              className="px-4 py-2 text-sm rounded bg-primary text-primary-foreground disabled:opacity-50"
              disabled={selectedHours.length === 0}
              onClick={() => {
                const times = selectedHours.map((h) => `${h.toString().padStart(2, "0")}:00`).join(", ");
                alert(`Reserved ${times} on ${selectedDate.toDateString()}`);
              }}
            >
              Reserve
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
