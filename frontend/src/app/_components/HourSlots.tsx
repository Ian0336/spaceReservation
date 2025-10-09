"use client";

import React from "react";

type HourSlotsProps = {
  selectedDate: Date;
  reservedHours?: number[]; // hours 0-23
  selectedHours: number[];
  onToggle: (hour: number) => void;
};

function formatHour(hour: number): string {
  const label = hour.toString().padStart(2, "0");
  return `${label}:00`;
}

export default function HourSlots({
  selectedDate,
  reservedHours = [],
  selectedHours,
  onToggle,
}: HourSlotsProps) {
  console.log("selectedDate", selectedDate);
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const reservedSet = new Set(reservedHours);
  const selectedSet = new Set(selectedHours);

  return (
    <div className="w-full">
      <div className="grid grid-flow-col grid-rows-6 auto-cols-fr gap-2 p-2">
        {hours.map((h) => {
          const isReserved = reservedSet.has(h);
          const isSelected = selectedSet.has(h);
          const base =
            "px-3 py-3 rounded-lg text-center text-sm border transition-colors bg-card text-foreground border-border";
          const state = isReserved
            ? "opacity-50 cursor-not-allowed"
            : isSelected
            ? "bg-primary text-primary-foreground border-primary"
            : "";

          return (
            <button
              key={h}
              disabled={isReserved}
              aria-pressed={isSelected}
              aria-label={`${formatHour(h)} slot`}
              className={`${base} ${state}`}
              onClick={() => onToggle(h)}
            >
              {formatHour(h)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

