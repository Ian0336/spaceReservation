"use client";

import React from "react";
import type { TimeSlotWithDetails } from "@/lib/type";

type HourSlotsProps = {
  slots: TimeSlotWithDetails[] | null;
  selectedHours: number[];
  onToggle: (hour: number) => void;
  error?: string | null;
};

function formatHour(hour: number): string {
  const label = hour.toString().padStart(2, "0");
  return `${label}:00`;
}

function formatStatus(status: TimeSlotWithDetails["status"] | undefined): string | null {
  if (!status) return "未提供";
  if (status === "available") return null;
  if (status === "reserved") return "已預約";
  if (status === "blocked") return "已封鎖";
  return null;
}

export default function HourSlots({
  slots,
  selectedHours,
  onToggle,
  error,
}: HourSlotsProps) {
  if (error) {
    return (
      <div className="text-center text-sm text-destructive py-12">
        無法載入時段：{error}
      </div>
    );
  }

  if (!slots) {
    return (
      <div className="text-center text-sm opacity-60 py-12">
        尚未載入時段資料。
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="text-center text-sm opacity-60 py-12">
        該日期尚未開放預約。
      </div>
    );
  }

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const slotMap = new Map(slots.map((slot) => [slot.hour_0_23, slot]));
  const selectedSet = new Set(selectedHours);

  return (
    <div className="w-full">
      <div className="grid grid-flow-col grid-rows-6 auto-cols-fr gap-2 p-2">
        {hours.map((hour) => {
          const slot = slotMap.get(hour);
          const isAvailable = slot?.status === "available";
          const isSelected = isAvailable && selectedSet.has(hour);
          const statusLabel = formatStatus(slot?.status);

          const base =
            "px-3 py-3 rounded-lg text-center text-sm border transition-colors bg-card text-foreground border-border flex flex-col items-center justify-center gap-1";
          const state = isAvailable
            ? isSelected
              ? "bg-primary text-primary-foreground border-primary"
              : "hover:bg-primary/10"
            : "opacity-50 cursor-not-allowed";

          return (
            <button
              key={hour}
              type="button"
              disabled={!isAvailable}
              aria-pressed={isSelected}
              aria-label={`${formatHour(hour)} slot`}
              className={`${base} ${state}`}
              onClick={() => {
                if (isAvailable) {
                  onToggle(hour);
                }
              }}
            >
              <span>{formatHour(hour)}</span>
              {statusLabel ? (
                <span className="text-xs opacity-70">{statusLabel}</span>
              ) : null}
              {isAvailable && slot?.price !== undefined && (
                <span className="text-xs font-semibold mt-1">NT$ {slot.price.toFixed(0)}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
