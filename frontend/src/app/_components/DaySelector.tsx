"use client";

import React from "react";

type DaySelectorProps = {
  selectedDate: Date;
  onSelect: (date: Date) => void;
  days?: Date[];
};

const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// function startOfWeek(date: Date): Date {
//   const d = new Date(date);
//   const day = (d.getDay() + 6) % 7; // convert Sunday=0 to 6
//   d.setHours(0, 0, 0, 0);
//   d.setDate(d.getDate() - day);
//   return d;
// }

export default function DaySelector({ selectedDate, onSelect, days }: DaySelectorProps) {
  const weekStart = (new Date());
  if (!days) {
    days = Array.from({ length: 14 }, (_, i) => {
      const dt = new Date(weekStart);
      dt.setDate(weekStart.getDate() + i);
      return dt;
    });
  }

  return (
    <div className="w-full overflow-x-auto no-scrollbar">
      <div className="flex gap-2 px-2 py-1">
        {days.map((d, idx) => {
          const isSelected = d.toDateString() === selectedDate.toDateString();
          const base = "shrink-0 px-3 py-2 rounded-full border text-sm transition-colors bg-card text-foreground border-border";
          const active = isSelected
            ? "bg-primary text-primary-foreground border-primary"
            : "";
          const weekdayIndex = (d.getDay() + 6) % 7;
          const dayLabel = dayLabels[weekdayIndex] ?? dayLabels[idx % dayLabels.length];
          return (
            <button
              key={idx}
              aria-pressed={isSelected}
              className={`${base} ${active}`}
              onClick={() => onSelect(d)}
            >
              <div className="flex items-center gap-2">
                <span className="font-medium">{dayLabel}</span>
                <span className="opacity-70">
                  {d.getMonth() + 1}/{d.getDate()}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

