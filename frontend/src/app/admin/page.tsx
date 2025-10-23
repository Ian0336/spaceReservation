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
import { slotsAPI, reservationsAPI, TimeSlotWithDetails, ReservationSummary, APIError, TimeSlot } from "@/lib/api";
import { toISODate, parseISODate, formatDate, formatDateHeading, formatHour, summarizeHours, coerceNotes } from "@/lib/utils";

const DISPLAY_TIMEZONE = "Asia/Taipei";

// Default space ID (you may want to make this dynamic)
const DEFAULT_SPACE_ID = 1;
const DEFAULT_USER_ID = 1; // For creating reservations

function buildSlots(
  slots: TimeSlotWithDetails[],
  reservations: Map<string, ReservationSummary>,
): SlotInfo[] {
  const slotMap = new Map<number, TimeSlotWithDetails>();
  slots.forEach(slot => slotMap.set(slot.hour_0_23, slot));

  return Array.from({ length: 24 }, (_, hour) => {
    const slot = slotMap.get(hour);
    
    if (!slot) {
      // If slot doesn't exist yet, it's not available
      return { hour, status: "available" as TimeSlotStatus };
    }

    if (slot.status === "blocked") {
      return { hour, status: "blocked" as TimeSlotStatus };
    }

    if (slot.status === "reserved" && slot.reservation_ref) {
      const reservation = reservations.get(slot.reservation_ref);
      if (reservation) {
        // Convert to frontend Reservation format
        const frontendReservation: Reservation = {
          id: reservation.reservation_ref,
          space: reservation.space_name,
          date: reservation.date_ymd,
          hours: reservation.hours,
          status: "confirmed",
          contactName: reservation.user_name,
          contactEmail: reservation.user_email,
          notes: reservation.notes,
        };
        return {
          hour,
          status: "reserved" as TimeSlotStatus,
          reservation: frontendReservation,
        };
      }
    }

    return { hour, status: "available" as TimeSlotStatus };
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
  const [slots, setSlots] = useState<SlotInfo[]>([]);
  const [slotsByDate, setSlotsByDate] = useState<Record<string, SlotInfo[]>>({});
  const [availableDateIsos, setAvailableDateIsos] = useState<string[]>([]);
  const [allDateIsos, setAllDateIsos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formState, setFormState] = useState<ReservationFormState>({
    space: "",
    contactName: "",
    contactEmail: "",
    notes: "",
    status: "confirmed",
  });

  const selectedDate = parseISODate(selectedDateIso);
  const selectedSlot = selectedHour === null
    ? undefined
    : slots.find((slot) => slot.hour === selectedHour);
  const selectedReservation = selectedSlot?.reservation;

  const loadSlots = async () => {
    setLoading(true);
    setError(null);
    try {
      const [slotsData, reservationsData] = await Promise.all([
        slotsAPI.list({
          space_id: DEFAULT_SPACE_ID,
          with_details: true,
        }),
        reservationsAPI.list({
          space_id: DEFAULT_SPACE_ID,
        }),
      ]);
      const reservationsMap = new Map<string, ReservationSummary>();
      (reservationsData as ReservationSummary[]).forEach((res) => {
        reservationsMap.set(res.reservation_ref, res);
      });

      const groupedSlots = new Map<string, TimeSlotWithDetails[]>();
      (slotsData as TimeSlotWithDetails[]).forEach((slot) => {
        if (!groupedSlots.has(slot.date_ymd.split("T")[0])) {
          groupedSlots.set(slot.date_ymd.split("T")[0], []);
        }
        groupedSlots.get(slot.date_ymd.split("T")[0])!.push(slot);
      });
      setAllDateIsos(Array.from(groupedSlots.keys()));


      const now = new Date();


      const nextSlotsByDate: Record<string, SlotInfo[]> = {};
      const availableDates: string[] = [];
      console.log(groupedSlots);
      groupedSlots.forEach((entries, date) => {
        const slotInfos = buildSlots(entries, reservationsMap).filter(
          () => new Date(date).setHours(0, 0, 0, 0) >= now.setHours(0, 0, 0, 0),
        );
        

        if (slotInfos.length > 0) {
          nextSlotsByDate[date] = slotInfos;
          availableDates.push(date);
        }
      });
      const sortedDates = availableDates.sort();
      setSlotsByDate(nextSlotsByDate);
      setAvailableDateIsos(sortedDates);
    } catch (err) {
      console.error("Failed to load slots:", err);
      setSlotsByDate({});
      setAvailableDateIsos([]);
      setAllDateIsos([]);
      setSlots([] as SlotInfo[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSlots();
  }, []);

  useEffect(() => {
    if (availableDateIsos.length === 0) {
      setIsModalOpen(false);
      setSelectedHour(null);
      setSlots([]);
      return;
    }

    if (!availableDateIsos.includes(selectedDateIso)) {
      setSelectedDateIso(availableDateIsos[0]);
      setIsModalOpen(false);
      setSelectedHour(null);
      return;
    }

    setSlots(slotsByDate[selectedDateIso] ?? []);
  }, [availableDateIsos, selectedDateIso, slotsByDate]);

  // Update form state when reservation changes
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

  const handleSaveReservation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedReservation) {
      return;
    }

    try {
      await reservationsAPI.update(selectedReservation.id, {
        notes: coerceNotes(formState.notes),
      });
      
      // Reload slots
      await loadSlots();
      handleCloseModal();
    } catch (err) {
      const error = err as APIError;
      setError(error.message || "Failed to update reservation");
      console.error("Failed to update reservation:", err);
    }
  };

  const handleReleaseSlot = async () => {
    if (!selectedReservation || selectedHour === null) {
      return;
    }

    try {
      await reservationsAPI.releaseSlots({
        reservation_ref: selectedReservation.id,
        hours: [selectedHour],
      });
      
      // Reload slots
      await loadSlots();
      handleCloseModal();
    } catch (err) {
      const error = err as APIError;
      setError(error.message || "Failed to release slot");
      console.error("Failed to release slot:", err);
    }
  };

  const handleCreateReservation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedHour === null) {
      return;
    }

    try {
      // For demo, we'll use a default user ID
      // In production, you'd get this from authentication
      await reservationsAPI.create({
        space_id: DEFAULT_SPACE_ID,
        user_id: DEFAULT_USER_ID,
        date_ymd: selectedDateIso,
        hours: [selectedHour],
        notes: coerceNotes(formState.notes),
      });
      
      // Reload slots
      await loadSlots();
      handleCloseModal();
    } catch (err) {
      const error = err as APIError;
      setError(error.message || "Failed to create reservation");
      console.error("Failed to create reservation:", err);
    }
  };

  const handleToggleBlocked = async () => {
    if (selectedHour === null || selectedSlot?.reservation) {
      return;
    }

    try {
      const currentSlot = slots.find((slot) => slot.hour === selectedHour);
      if (!currentSlot) {
        return;
      }
      const newStatus = currentSlot.status === "blocked" ? "available" : "blocked";
      
      const slotsData = await slotsAPI.list({
        space_id: DEFAULT_SPACE_ID,
        date_ymd: selectedDateIso,
      });
      
      const slot = (slotsData as TimeSlot[]).find(s => s.hour_0_23 === selectedHour);
      if (slot) {
        await slotsAPI.update(slot.id, { status: newStatus });
        await loadSlots();
        handleCloseModal();
      }
    } catch (err) {
      const error = err as APIError;
      setError(error.message || "Failed to toggle blocked status");
      console.error("Failed to toggle blocked:", err);
    }
  };

  const modalTitle = selectedSlot
    ? `${formatDate(selectedDateIso)} · ${formatHour(selectedSlot.hour)}`
    : "";

  const handleCreateDate = async (dateIso: string, blockedHours: number[]) => {
    try {
      setLoading(true);
      setError(null);
      
      await slotsAPI.createBatch({
        space_id: DEFAULT_SPACE_ID,
        date_ymd: dateIso,
        timezone: DISPLAY_TIMEZONE,
        blocked_hours: blockedHours,
      });
      
      setSelectedDateIso(dateIso);
      setSelectedHour(null);
      setIsAddDateOpen(false);
      
      // Reload slots for new date
      await loadSlots();
    } catch (err) {
      const error = err as APIError;
      
      // Handle specific error cases
      if (error.status === 409) {
        setError("此日期已有時段存在。請選擇其他日期或直接查看現有時段。");
        // Still switch to that date to show existing slots
        setSelectedDateIso(dateIso);
        setIsAddDateOpen(false);
        await loadSlots();
      } else {
        setError(error.message || "Failed to create date");
      }
      
      console.error("Failed to create date:", err);
    } finally {
      setLoading(false);
    }
  };
  console.log(availableDateIsos);
  return (
    <div className="flex flex-col bg-background text-foreground h-full">
      <AdminHeader formattedDate={formatDateHeading(selectedDateIso)} />

      <main className="flex-1 p-4 space-y-4">
        {error && (
          <div className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <section className="space-y-3">
          <header className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">管理日期</h2>
              <p className="text-xs opacity-70">
                新增可供預約的日期並設定封鎖時段。
              </p>
            </div>
            <button
              type="button"
              className="rounded bg-primary px-3 py-2 text-xs font-semibold uppercase tracking-wide text-primary-foreground disabled:opacity-50"
              onClick={() => setIsAddDateOpen(true)}
              disabled={loading}
            >
              新增日期
            </button>
          </header>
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
            days={availableDateIsos.map((dateIso) => parseISODate(dateIso))}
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
            {loading ? (
              <div className="text-center text-sm opacity-60 py-8">Loading...</div>
            ) : slots.length > 0 ? (
              <SlotGrid
                slots={slots}
                selectedHour={selectedHour}
                onSelect={handleSelectHour}
                palette={palette}
                statusLabel={statusLabel}
                formatHour={formatHour}
              />
            ) : (
              <div className="text-center text-sm opacity-60 py-8">此日期尚未設定時段。</div>
            )}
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
        existingDates={allDateIsos}
        defaultDate={selectedDateIso}
        onClose={() => setIsAddDateOpen(false)}
        onSubmit={handleCreateDate}
      />
    </div>
  );
}
