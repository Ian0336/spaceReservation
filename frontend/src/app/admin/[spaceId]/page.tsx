"use client";

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import DaySelector from "../../_components/DaySelector";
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
  TimeSlotWithDetails,
  ReservationSummary, 
  TimeSlot,
} from "@/lib/type";
import { slotsAPI, reservationsAPI, APIError, } from "@/lib/api";
import { toISODate, parseISODate, formatDate, formatDateHeading, formatHour, summarizeHours, coerceNotes } from "@/lib/utils";
import { useLiff } from "@/store/LiffContext";
import LoadingOverlay from "../../_components/Loading";

const DISPLAY_TIMEZONE = "Asia/Taipei";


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
      return { hour, status: "available" as TimeSlotStatus, price: 0 };
    }

    if (slot.status === "blocked") {
      return { 
        hour, 
        status: "blocked" as TimeSlotStatus, 
        slotId: slot.id,
        paymentStatus: slot.payment_status,
        price: slot.price ?? 0,
      };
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
          paymentStatus: slot.payment_status,
          contactName: reservation.user_name,
          contactEmail: reservation.user_email,
          notes: reservation.notes,
          totalPrice: reservation.total_price,
        };
        return {
          hour,
          status: "reserved" as TimeSlotStatus,
          slotId: slot.id,
          paymentStatus: slot.payment_status,
          price: slot.price ?? 0,
          reservation: frontendReservation,
        };
      }
    }

    return { 
      hour, 
      status: "available" as TimeSlotStatus, 
      slotId: slot.id,
      paymentStatus: slot.payment_status,
      price: slot.price ?? 0,
    };
  });
}

const palette: Record<TimeSlotStatus, string> = {
  available:
    "border-border bg-card text-foreground",
  reserved:
    "border-accent bg-accent text-accent-foreground",
  paid:
    "border-accent bg-accent text-accent-foreground border-green-700",
  cancelled:
    "border-destructive bg-destructive text-destructive-foreground",
  blocked:
    "border-popover bg-popover text-popover-foreground opacity-80",
  
};

const statusLabel: Record<TimeSlotStatus, string> = {
  available: "可預約",
  reserved: "已預約",
  paid: "已付款",
  cancelled: "已取消",
  blocked: "暫停使用",
  
};

const legendItems: { status: TimeSlotStatus; label: string }[] = [
  { status: "available", label: "可預約" },
  { status: "reserved", label: "已預約" },
  { status: "paid", label: "已付款" },
  { status: "cancelled", label: "已取消" },
  { status: "blocked", label: "暫停使用" },
  
];

export default function AdminPage({ params }: { params: { spaceId: string } }) {
  const { spaceId } = params;
  const spaceIdNumber = useMemo(() => {
    const parsed = Number(spaceId);
    return Number.isFinite(parsed) ? parsed : NaN;
  }, [spaceId]);

  const { loading: liffLoading, userId } = useLiff();
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() =>
    toISODate(new Date()),
  );
  const [activeHour, setActiveHour] = useState<number | null>(null);
  const [selectedHours, setSelectedHours] = useState<number[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddDateOpen, setIsAddDateOpen] = useState(false);
  const [slots, setSlots] = useState<SlotInfo[]>([]);
  const [slotsByDate, setSlotsByDate] = useState<Record<string, SlotInfo[]>>({});
  const [availableDateIsos, setAvailableDateIsos] = useState<string[]>([]);
  const [allDateIsos, setAllDateIsos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [formState, setFormState] = useState<ReservationFormState>({
    space: "",
    contactName: "",
    contactEmail: "",
    notes: "",
    price: 0,
    status: "confirmed",
  });

  const selectedDate = parseISODate(selectedDateIso);
  const activeSlot = useMemo(
    () =>
      activeHour === null
        ? undefined
        : slots.find((slot) => slot.hour === activeHour),
    [activeHour, slots],
  );
  const selectedReservation = activeSlot?.reservation;

  const loadSlots = useCallback(async () => {
    if (!spaceIdNumber || isNaN(spaceIdNumber)) {
      return;
    }
    setLoading(true);
    try {
      const [slotsData, reservationsData] = await Promise.all([
        slotsAPI.list({
          space_id: spaceIdNumber,
          with_details: true,
        }),
        reservationsAPI.list({
          space_id: spaceIdNumber,
        }),
      ]);
      const reservationsMap = new Map<string, ReservationSummary>();
      
      if (reservationsData) {
        (reservationsData as ReservationSummary[]).forEach((res) => {
          reservationsMap.set(res.reservation_ref, res);
        });
      }

      const groupedSlots = new Map<string, TimeSlotWithDetails[]>();
      if (slotsData) {
        (slotsData as TimeSlotWithDetails[]).forEach((slot) => {
          const dateKey = slot.date_ymd?.slice(0, 10);
          if (!dateKey) {
            return;
          }
          if (!groupedSlots.has(dateKey)) {
            groupedSlots.set(dateKey, []);
          }
          groupedSlots.get(dateKey)!.push(slot);
        });
      }

      setAllDateIsos(Array.from(groupedSlots.keys()));

      const now = new Date();

      const nextSlotsByDate: Record<string, SlotInfo[]> = {};
      const availableDates: string[] = [];
      groupedSlots.forEach((entries, dateIso) => {
        const slotInfos = buildSlots(entries, reservationsMap).filter(
          () => new Date(dateIso).setHours(0, 0, 0, 0) >= now.setHours(0, 0, 0, 0),
        );

        if (slotInfos.length > 0) {
          nextSlotsByDate[dateIso] = slotInfos;
          availableDates.push(dateIso);
        }
      });

      const sortedDates = availableDates.sort();
      setSlotsByDate(nextSlotsByDate);
      setAvailableDateIsos(sortedDates);
    } catch (err) {
      console.error("Failed to load slots:", err);
      toast.error("載入時段失敗，請稍後再試");
      setSlotsByDate({});
      setAvailableDateIsos([]);
      setAllDateIsos([]);
      setSlots([] as SlotInfo[]);
    } finally {
      setLoading(false);
    }
  }, [spaceIdNumber]);

  // Only load slots after authentication is complete
  useEffect(() => {
    if (!liffLoading && userId) {
      loadSlots();
    }
  }, [liffLoading, userId, loadSlots]);

  useEffect(() => {
    if (availableDateIsos.length === 0) {
      setIsModalOpen(false);
      setActiveHour(null);
      setSelectedHours([]);
      setSlots([]);
      return;
    }

    if (!availableDateIsos.includes(selectedDateIso)) {
      setSelectedDateIso(availableDateIsos[0]);
      setIsModalOpen(false);
      setActiveHour(null);
      setSelectedHours([]);
      return;
    }

    setSlots(slotsByDate[selectedDateIso] ?? []);
    setSelectedHours([]);
    setActiveHour(null);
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
        paymentStatus: selectedReservation.paymentStatus,
        price: activeSlot?.price ?? 0,
      });
    } else {
      setFormState({
        space: "",
        contactName: "",
        contactEmail: "",
        notes: "",
        status: "confirmed",
        paymentStatus: activeSlot?.paymentStatus,
        price: activeSlot?.price ?? 0,
      });
    }
  }, [selectedReservation, activeSlot]);

  const handleSlotClick = (hour: number) => {
    const slot = slots.find((item) => item.hour === hour);
    if (!slot) {
      return;
    }

    if (slot.reservation) {
      setSelectedHours([]);
      setActiveHour(hour);
      setIsModalOpen(true);
      return;
    }

    setIsModalOpen(false);
    setActiveHour(null);
    setSelectedHours((prev) =>
      prev.includes(hour)
        ? prev.filter((value) => value !== hour)
        : [...prev, hour].sort((a, b) => a - b),
    );
  };

  const handleOpenSlotModal = (hour: number) => {
    setSelectedHours([]);
    setActiveHour(hour);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setActiveHour(null);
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
    console.log('formState', formState);
    try {
      // Update reservation
      await reservationsAPI.update(selectedReservation.id, {
        space_id: spaceIdNumber,
        notes: coerceNotes(formState.notes),
        payment_status: formState.paymentStatus,
      });
      
      // Reload slots
      await loadSlots();
      handleCloseModal();
      toast.success("預約更新成功");
    } catch (err) {
      const error = err as APIError;
      toast.error(error.message || "更新預約失敗");
      console.error("Failed to update reservation:", err);
    }
  };

  const handleReleaseSlot = async () => {
    if (!selectedReservation || activeHour === null) {
      return;
    }

    try {
      await reservationsAPI.releaseSlots({
        reservation_ref: selectedReservation.id,
        hours: [activeHour],
        space_id: spaceIdNumber,
      });
      
      // Reload slots
      await loadSlots();
      handleCloseModal();
      setSelectedHours([]);
    } catch (err) {
      const error = err as APIError;
      toast.error(error.message || "釋放時段失敗");
      console.error("Failed to release slot:", err);
    }
  };

  const handleDeleteReservation = async () => {
    if (!selectedReservation) {
      return;
    }

    const confirmed = window.confirm("確定要取消整筆預約嗎？");
    if (!confirmed) {
      return;
    }

    try {
      await reservationsAPI.delete(selectedReservation.id, {
        space_id: spaceIdNumber,
      });
      await loadSlots();
      handleCloseModal();
      setSelectedHours([]);
      toast.success("預約已取消");
    } catch (err) {
      const error = err as APIError;
      toast.error(error.message || "取消預約失敗");
      console.error("Failed to delete reservation:", err);
    }
  };

  const handleToggleBlocked = async () => {
    if (activeHour === null || activeSlot?.reservation) {
      return;
    }

    try {
      const currentSlot = activeSlot ?? slots.find((slot) => slot.hour === activeHour);
      if (!currentSlot) {
        return;
      }
      const newStatus = currentSlot.status === "blocked" ? "available" : "blocked";

      if (currentSlot.slotId) {
        await slotsAPI.update(currentSlot.slotId, { 
          status: newStatus, 
          space_id: spaceIdNumber,
        });
      } else {
        const slotsData = await slotsAPI.list({
          space_id: spaceIdNumber,
          date_ymd: selectedDateIso,
        });

        const slot = (slotsData as TimeSlot[]).find(
          (s) => s.hour_0_23 === activeHour,
        );
        if (!slot) {
          return;
        }
        await slotsAPI.update(slot.id, { 
          status: newStatus, 
          space_id: spaceIdNumber,
        });
      }

      await loadSlots();
      handleCloseModal();
      setSelectedHours([]);
      toast.success(newStatus === "blocked" ? "時段已封鎖" : "時段已解除封鎖");
    } catch (err) {
      const error = err as APIError;
      toast.error(error.message || "更新時段狀態失敗");
      console.error("Failed to toggle blocked:", err);
    }
  };

  const handleUpdatePrice = async (price: number) => {
    if (activeHour === null || !activeSlot) {
      return;
    }

    try {
      if (activeSlot.slotId) {
        await slotsAPI.update(activeSlot.slotId, {
          space_id: spaceIdNumber,
          price: price,
        });
        await loadSlots();
        handleCloseModal();
        toast.success("價格更新成功");
      }
    } catch (err) {
      const error = err as APIError;
      toast.error(error.message || "價格更新失敗");
      console.error("Failed to update price:", err);
    }
  };

  const handleBulkUpdate = async (status: "available" | "blocked") => {
    if (selectedHours.length === 0) {
      return;
    }

    const slotIds = selectedHours
      .map((hour) => slots.find((slot) => slot.hour === hour)?.slotId)
      .filter((id): id is number => typeof id === "number");

    if (slotIds.length === 0) {
      toast.error("選取的時段無法更新。請確認這些時段已經建立。");
      return;
    }

    try {
      setBulkUpdating(true);
      await slotsAPI.batchUpdate({
        slot_ids: slotIds,
        status,
        space_id: spaceIdNumber,
      });
      await loadSlots();
      setSelectedHours([]);
      setActiveHour(null);
      setIsModalOpen(false);
    } catch (err) {
      const error = err as APIError;
      toast.error(error.message || "批量更新時段失敗");
      console.error("Failed to update slots:", err);
    } finally {
      setBulkUpdating(false);
    }
  };

  const modalTitle = activeSlot
    ? `${formatDate(selectedDateIso)} · ${formatHour(activeSlot.hour)}`
    : "";

  const handleCreateDates = async (dateIsos: string[], blockedHours: number[], prices: Record<number, number>) => {
    if (dateIsos.length === 0) {
      return;
    }

    setLoading(true);

    const createdDates: string[] = [];
    const conflictedDates: string[] = [];
    const failedMessages: string[] = [];

    try {
      for (const dateIso of dateIsos) {
        try {
          // Convert prices object to array of 24 prices (one for each hour 0-23)
          const pricesArray: number[] = [];
          for (let hour = 0; hour < 24; hour++) {
            if (prices[hour]) {
              pricesArray.push(prices[hour]);
            } else {
              toast.error(`時段 ${formatHour(hour)} 的價格無效`);
              return;
            }
          }

          await slotsAPI.createBatch({
            space_id: spaceIdNumber,
            date_ymd: dateIso,
            timezone: DISPLAY_TIMEZONE,
            blocked_hours: blockedHours,
            prices: pricesArray,
          });
          createdDates.push(dateIso);
        } catch (err) {
          const error = err as APIError;
          if (error.status === 409) {
            conflictedDates.push(dateIso);
          } else {
            failedMessages.push(
              `${dateIso}: ${error.message || "建立時段失敗"}`,
            );
          }
          console.error("Failed to create date:", err);
        }
      }
    } finally {
      await loadSlots();
      setLoading(false);
    }

    if (createdDates.length > 0) {
      setSelectedDateIso(createdDates[createdDates.length - 1]);
      setActiveHour(null);
      setSelectedHours([]);
      setIsAddDateOpen(false);
    } else if (conflictedDates.length > 0) {
      toast.warning(`${conflictedDates.join("、")} 已有時段存在`);
      setSelectedDateIso(conflictedDates[0]);
      setActiveHour(null);
      setSelectedHours([]);
      setIsAddDateOpen(false);
    }

    if (failedMessages.length > 0) {
      toast.error(failedMessages.join("；"));
    }
  };

  return (
    <div className="flex flex-col bg-background text-foreground h-full">
      {loading ? <LoadingOverlay /> : null}
      <AdminHeader formattedDate={formatDateHeading(selectedDateIso)} />

      <main className="flex-1 p-4 space-y-4">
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
              setSelectedHours([]);
              setActiveHour(null);
              setIsModalOpen(false);
            }}
          />
        </section>

        <section className="space-y-4">
          <LegendList items={legendItems} palette={palette} />

          <div className="space-y-3">
            <h3 className="text-sm font-semibold">時段總覽</h3>
            {loading ? (
              <LoadingOverlay/>
            ) : slots.length > 0 ? (
              <>
                <SlotGrid
                  slots={slots}
                  selectedHours={selectedHours}
                  activeHour={activeHour}
                  onSelect={handleSlotClick}
                  palette={palette}
                  statusLabel={statusLabel}
                  formatHour={formatHour}
                />
                {selectedHours.length > 0 ? (
                  <div className="sticky bottom-0 left-0 right-0 flex flex-col gap-2 rounded-lg border border-border/70 bg-muted px-3 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                    <span className="font-semibold">
                      已選取 {selectedHours.length} 個時段
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedHours([])}
                        className="rounded border border-border px-3 py-1.5 uppercase tracking-wide"
                        disabled={bulkUpdating || loading}
                      >
                        清除選取
                      </button>
                      {selectedHours.length === 1 ? (
                        <button
                          type="button"
                          onClick={() => handleOpenSlotModal(selectedHours[0])}
                          className="rounded border border-border px-3 py-1.5 uppercase tracking-wide"
                          disabled={bulkUpdating || loading}
                        >
                          管理此時段
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => handleBulkUpdate("available")}
                        className="rounded bg-primary/10 px-3 py-1.5 font-semibold uppercase tracking-wide text-primary"
                        disabled={bulkUpdating || loading}
                      >
                        標記為可預約
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBulkUpdate("blocked")}
                        className="rounded bg-destructive/10 px-3 py-1.5 font-semibold uppercase tracking-wide text-destructive"
                        disabled={bulkUpdating || loading}
                      >
                        標記為封鎖
                      </button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="text-center text-sm opacity-60 py-8">此日期尚未設定時段。</div>
            )}
          </div>
        </section>
      </main>

      <SlotModal
        open={Boolean(isModalOpen && activeSlot)}
        slot={activeSlot}
        title={modalTitle}
        formState={formState}
        statusLabel={statusLabel}
        summarizeHours={summarizeHours}
        onClose={handleCloseModal}
        onChange={handleReservationChange}
        onSave={handleSaveReservation}
        onRelease={handleReleaseSlot}
        onDeleteReservation={handleDeleteReservation}
        onUpdatePrice={handleUpdatePrice}
        onToggleBlocked={handleToggleBlocked}
      />

      <AddDateModal
        open={isAddDateOpen}
        existingDates={allDateIsos}
        defaultDate={selectedDateIso}
        onClose={() => setIsAddDateOpen(false)}
        onSubmit={handleCreateDates}
      />
    </div>
  );
}
