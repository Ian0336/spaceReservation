"use client";

import React, { FormEvent, useEffect, useState } from "react";
import DaySelector from "../_components/DaySelector";
import AdminHeader from "./_components/AdminHeader";
import LegendList from "./_components/LegendList";
import SlotGrid from "./_components/SlotGrid";
import SlotModal from "./_components/SlotModal";
import AddDateModal from "./_components/AddDateModal";
import {
  Reservation,
  ReservationFormState,
  ReservationStatus,
  SlotInfo,
  TimeSlotStatus,
} from "./types";

const initialReservations: Reservation[] = [
  {
    id: "res-001",
    space: "Main Hall",
    date: "2024-05-21",
    hours: [9, 10, 11],
    status: "confirmed",
    contactName: "Kai Chen",
    contactEmail: "kai@example.com",
    notes: "Setup starts 30 minutes before.",
  },
  {
    id: "res-002",
    space: "Meeting Room B",
    date: "2024-05-24",
    hours: [13, 14],
    status: "confirmed",
    contactName: "Mei Wang",
    contactEmail: "mei@example.com",
  },
  {
    id: "res-003",
    space: "Studio 3",
    date: "2024-06-02",
    hours: [18, 19, 20, 21],
    status: "cancelled",
    contactName: "Ella Huang",
    contactEmail: "ella@example.com",
    notes: "Waiting on payment confirmation.",
  },
];

const initialBlockedSlots: Record<string, number[]> = {
  "2024-05-21": [22, 23],
  "2024-05-24": [7],
};

const initialAvailableDates = Array.from(
  new Set([
    ...initialReservations.map((reservation) => reservation.date),
    ...Object.keys(initialBlockedSlots),
  ]),
).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

const DISPLAY_LOCALE = "zh-TW";
const DISPLAY_TIMEZONE = "Asia/Taipei";

function formatIsoDate(
  value: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month ?? 1) - 1, day));
  return new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    timeZone: DISPLAY_TIMEZONE,
    ...options,
  }).format(date);
}

function formatDate(value: string): string {
  return formatIsoDate(value, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateHeading(isoDate: string): string {
  return formatIsoDate(isoDate, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

function summarizeHours(hours: number[]): string {
  const sorted = [...hours].sort((a, b) => a - b);
  const ranges: string[] = [];

  for (let i = 0; i < sorted.length; ) {
    const start = sorted[i];
    let end = start;

    while (i + 1 < sorted.length && sorted[i + 1] === end + 1) {
      i += 1;
      end = sorted[i];
    }

    if (start === end) {
      ranges.push(formatHour(start));
    } else {
      ranges.push(`${formatHour(start)} - ${formatHour(end + 1)}`);
    }

    i += 1;
  }

  return ranges.join(", ");
}

function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseISODate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day);
}

function coerceNotes(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function buildSlots(
  reservations: Reservation[],
  blockedSlots: Record<string, number[]>,
  isoDate: string,
): SlotInfo[] {
  const blocked = new Set(blockedSlots[isoDate] ?? []);

  return Array.from({ length: 24 }, (_, hour) => {
    const reservation = reservations.find(
      (entry) => entry.date === isoDate && entry.hours.includes(hour),
    );

    if (reservation) {
      return {
        hour,
        status: reservation.status === "cancelled" ? "cancelled" : "reserved",
        reservation,
      };
    }

    if (blocked.has(hour)) {
      return { hour, status: "blocked" };
    }

    return { hour, status: "available" };
  });
}

const palette: Record<TimeSlotStatus, string> = {
  available:
    "border-border bg-card text-foreground hover:border-primary/60 hover:text-primary",
  reserved:
    "border-accent bg-accent text-accent-foreground",
  cancelled:
    "border-destructive bg-destructive text-destructive-foreground",
  blocked:
    "border-popover bg-popover text-popover-foreground",
};

const statusLabel: Record<TimeSlotStatus, string> = {
  available: "可預約",
  reserved: "已預約",
  cancelled: "已取消",
  blocked: "暫停使用",
};

const legendItems: { status: TimeSlotStatus; label: string }[] = [
  { status: "available", label: "可預約" },
  { status: "reserved", label: "已預約" },
  { status: "cancelled", label: "已取消" },
  { status: "blocked", label: "暫停使用" },
];

export default function AdminPage() {
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() =>
    toISODate(new Date()),
  );
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddDateOpen, setIsAddDateOpen] = useState(false);
  const [reservations, setReservations] = useState(initialReservations);
  const [blockedSlots, setBlockedSlots] = useState(initialBlockedSlots);
  const [availableDates, setAvailableDates] =
    useState<string[]>(initialAvailableDates);
  const [formState, setFormState] = useState<ReservationFormState>({
    space: "",
    contactName: "",
    contactEmail: "",
    notes: "",
    status: "confirmed",
  });

  const selectedDate = parseISODate(selectedDateIso);
  const slots = buildSlots(reservations, blockedSlots, selectedDateIso);
  const selectedSlot =
    selectedHour === null
      ? undefined
      : slots.find((slot) => slot.hour === selectedHour);
  const selectedReservation = selectedSlot?.reservation;

  useEffect(() => {
    if (selectedReservation) {
      setFormState({
        space: selectedReservation.space,
        contactName: selectedReservation.contactName,
        contactEmail: selectedReservation.contactEmail,
        notes: selectedReservation.notes ?? "",
        status: selectedReservation.status,
      });
    } else {
      setFormState({
        space: "",
        contactName: "",
        contactEmail: "",
        notes: "",
        status: "confirmed",
      });
    }
  }, [selectedReservation]);

  const handleSelectHour = (hour: number) => {
    setSelectedHour(hour);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedHour(null);
  };

  const handleReservationChange = (
    field: keyof ReservationFormState,
    value: string,
  ) => {
    setFormState((prev) => ({
      ...prev,
      [field]: field === "status" ? (value as ReservationStatus) : value,
    }));
  };

  const handleSaveReservation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedReservation) {
      return;
    }

    setReservations((prev) =>
      prev.map((reservation) =>
        reservation.id === selectedReservation.id
          ? {
              ...reservation,
              space: formState.space,
              contactName: formState.contactName,
              contactEmail: formState.contactEmail,
              notes: coerceNotes(formState.notes),
              status: formState.status,
            }
          : reservation,
      ),
    );
  };

  const handleReleaseSlot = () => {
    if (!selectedReservation || selectedHour === null) {
      return;
    }

    setReservations((prev) => {
      const updated: Reservation[] = [];

      for (const reservation of prev) {
        if (reservation.id !== selectedReservation.id) {
          updated.push(reservation);
          continue;
        }

        const remainingHours = reservation.hours.filter(
          (hour) => hour !== selectedHour,
        );

        if (remainingHours.length > 0) {
          updated.push({ ...reservation, hours: remainingHours });
        }
      }

      return updated;
    });
  };

  const handleCreateReservation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedHour === null) {
      return;
    }

    const id = `res-${Date.now()}`;

    const newReservation: Reservation = {
      id,
      space: formState.space,
      date: selectedDateIso,
      hours: [selectedHour],
      status: formState.status,
      contactName: formState.contactName,
      contactEmail: formState.contactEmail,
      notes: coerceNotes(formState.notes),
    };

    setReservations((prev) => [...prev, newReservation]);
    setBlockedSlots((prev) => {
      const current = prev[selectedDateIso] ?? [];
      if (!current.includes(selectedHour)) {
        return prev;
      }

      const filtered = current.filter((hour) => hour !== selectedHour);
      const next = { ...prev };
      if (filtered.length === 0) {
        delete next[selectedDateIso];
      } else {
        next[selectedDateIso] = filtered;
      }
      return next;
    });
  };

  const handleToggleBlocked = () => {
    if (selectedHour === null || selectedSlot?.reservation) {
      return;
    }

    setBlockedSlots((prev) => {
      const current = prev[selectedDateIso] ?? [];
      const exists = current.includes(selectedHour);
      const next = { ...prev };

      if (exists) {
        const filtered = current.filter((hour) => hour !== selectedHour);
        if (filtered.length === 0) {
          delete next[selectedDateIso];
        } else {
          next[selectedDateIso] = filtered;
        }
      } else {
        next[selectedDateIso] = [...current, selectedHour].sort((a, b) => a - b);
      }

      return next;
    });
  };

  const modalTitle = selectedSlot
    ? `${formatDate(selectedDateIso)} · ${formatHour(selectedSlot.hour)}`
    : "";

  const handleCreateDate = (dateIso: string, blockedHours: number[]) => {
    setAvailableDates((prev) => {
      if (prev.includes(dateIso)) {
        return prev;
      }

      const next = [...prev, dateIso].sort(
        (a, b) => new Date(a).getTime() - new Date(b).getTime(),
      );
      return next;
    });

    setBlockedSlots((prev) => {
      if (blockedHours.length === 0) {
        if (!prev[dateIso]) {
          return prev;
        }

        const next = { ...prev };
        delete next[dateIso];
        return next;
      }

      return {
        ...prev,
        [dateIso]: blockedHours,
      };
    });

    setSelectedDateIso(dateIso);
    setSelectedHour(null);
    setIsAddDateOpen(false);
  };

  return (
    <div className="flex flex-col bg-background text-foreground h-full">
      <AdminHeader formattedDate={formatDateHeading(selectedDateIso)} />

      <main className="flex-1 p-4 space-y-4">
        <section className="space-y-3">
          <header className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">可預約日期</h2>
              <p className="text-xs opacity-70">
                管理可供預約的日期並設定封鎖時段。
              </p>
            </div>
            <button
              type="button"
              className="rounded bg-primary px-3 py-2 text-xs font-semibold uppercase tracking-wide text-primary-foreground"
              onClick={() => setIsAddDateOpen(true)}
            >
              新增日期
            </button>
          </header>

          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {availableDates.length > 0 ? (
              availableDates.map((date) => (
                <li
                  key={date}
                  className={`rounded border px-3 py-2 ${date === selectedDateIso ? "border-primary text-primary font-medium" : "border-border"}`}
                >
                  {formatDate(date)}
                </li>
              ))
            ) : (
              <li className="text-xs opacity-60">
                目前尚未設定任何可預約日期。
              </li>
            )}
          </ul>
        </section>

        <section className="space-y-3">
          <header className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">選擇日期</h2>
              <p className="text-xs opacity-70">檢視該日所有場地時段與預約狀態</p>
            </div>
          </header>

          <DaySelector
            selectedDate={selectedDate}
            onSelect={(date) => {
              setSelectedDateIso(toISODate(date));
              setSelectedHour(null);
            }}
          />
        </section>

        <section className="space-y-4">
          <LegendList items={legendItems} palette={palette} />

          <div className="space-y-3">
            <h3 className="text-sm font-semibold">時段總覽</h3>
            <SlotGrid
              slots={slots}
              selectedHour={selectedHour}
              onSelect={handleSelectHour}
              palette={palette}
              statusLabel={statusLabel}
              formatHour={formatHour}
            />
          </div>
        </section>
      </main>

      <SlotModal
        open={Boolean(isModalOpen && selectedSlot)}
        slot={selectedSlot}
        title={modalTitle}
        formState={formState}
        statusLabel={statusLabel}
        summarizeHours={summarizeHours}
        onClose={handleCloseModal}
        onChange={handleReservationChange}
        onSave={handleSaveReservation}
        onCreate={handleCreateReservation}
        onRelease={handleReleaseSlot}
        onToggleBlocked={handleToggleBlocked}
      />

      <AddDateModal
        open={isAddDateOpen}
        existingDates={availableDates}
        defaultDate={selectedDateIso}
        onClose={() => setIsAddDateOpen(false)}
        onSubmit={handleCreateDate}
      />

    </div>
  );
}
