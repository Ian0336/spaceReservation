"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import DaySelector from "../_components/DaySelector";
import HourSlots from "./_components/HourSlots";
import ConfirmModal from "./_components/ConfirmModal";
import { spacesAPI, slotsAPI, reservationsAPI, usersAPI } from "@/lib/api";
import { TimeSlotWithDetails, Space } from "@/lib/type";
import { toISODate } from "@/lib/utils";
import { toast } from "react-toastify";
import { useLiff } from "@/store/LiffContext";
import { useRouter } from "next/navigation";
import LoadingOverlay from "../_components/Loading";
import LoadingButton from "../_components/LoadingButton";

function formatDateHeading(date: Date): string {
  return new Intl.DateTimeFormat("zh-TW", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export default function Home({ params }: { params: { spaceId: string } }) {
  const router = useRouter();

  const { loading: liffLoading, userId, user } = useLiff();
  const [mounted, setMounted] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedHours, setSelectedHours] = useState<number[]>([]);
  const [slots, setSlots] = useState<TimeSlotWithDetails[] | null>(null);
  const [slotLoadError, setSlotLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const { spaceId } = params;

  const spaceIdNumber = useMemo(() => {
    const parsed = Number(spaceId);
    return Number.isFinite(parsed) ? parsed : NaN;
  }, [spaceId]);
  const isSpaceIdValid = Number.isFinite(spaceIdNumber);
  const [spaceInfo, setSpaceInfo] = useState<Space | null>(null);
  const [spaceLoading, setSpaceLoading] = useState(true);

  // Load slots for selected date
  const loadSlots = useCallback(async (date: Date) => {
    if (!isSpaceIdValid) {
      toast.error("Invalid spaceId");
      setSlots(null);
      setSlotLoadError("Invalid spaceId");
      setSelectedHours([]);
      return;
    }

    const dateYmd = toISODate(date);
    setLoading(true);
    setSlots(null);
    setSlotLoadError(null);
    
    try {
      const slots = await slotsAPI.list({
        space_id: spaceIdNumber,
        date_ymd: dateYmd,
      });

      const slotList = slots as TimeSlotWithDetails[];
      const hasSlots = slotList.length > 0;

      if (!hasSlots) {
        setSelectedHours([]);
        setSlots([]);
        return;
      }

      setSlots(slotList);
    } catch (err: unknown) {
      console.error('Failed to load slots:', err);
      const message = (err as Error).message || 'Failed to load available slots';
      toast.error(message);
      setSelectedHours([]);
      setSlots(null);
      setSlotLoadError(message);
    } finally {
      setLoading(false);
    }
  }, [isSpaceIdValid, spaceIdNumber]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isSpaceIdValid) {
      toast.error("Invalid spaceId");
      setSlots(null);
      setSlotLoadError("Invalid spaceId");
      setSpaceInfo(null);
      setSpaceLoading(false);
      setSelectedHours([]);
    }
  }, [mounted, isSpaceIdValid]);

  useEffect(() => {
    if (!mounted || !isSpaceIdValid || liffLoading || !userId) {
      return;
    }

    let cancelled = false;
    setSpaceLoading(true);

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
          toast.error((err as Error).message || "無法載入空間資訊");
        }
      } finally {
        if (!cancelled) {
          setSpaceLoading(false);
        }
      }
    };
    const fetchIsAdmin = async () => {
      try {
        const isAdmin = await usersAPI.isAdmin(spaceIdNumber);
        if (!cancelled) {
          setIsAdmin(isAdmin.is_admin);
        }
      } catch (err) {
        console.error('Failed to check if user is admin:', err);
        if (!cancelled) {
          setIsAdmin(false);
        }
      }
    };

    fetchSpace();
    fetchIsAdmin();

    return () => {
      cancelled = true;
    };
  }, [mounted, isSpaceIdValid, spaceIdNumber, liffLoading, userId]);

  useEffect(() => {
    if (mounted && isSpaceIdValid && !liffLoading && userId) {
      loadSlots(selectedDate);
    }
  }, [selectedDate, mounted, isSpaceIdValid, liffLoading, userId, loadSlots]);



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

  const hasSlots = Array.isArray(slots) && slots.length > 0;
  const canInteractWithSlots = hasSlots && !slotLoadError;

  const handleReserve = () => {
    if (selectedHours.length === 0 || !isSpaceIdValid || !canInteractWithSlots) return;
    
    // Check user info before showing modal
    if (!userId || !user) {
      toast.error("User ID is required");
      return;
    }
    
    if (user?.email == undefined  || user?.phone == undefined || user?.email == "" || user?.phone == "") {
      toast.error("User email and phone are required");
      router.push(`/profile`);
      return;
    }

    // Show confirmation modal
    setShowConfirmModal(true);
  };

  const handleConfirm = async () => {
    if (selectedHours.length === 0 || !isSpaceIdValid || !canInteractWithSlots) return;
    
    setCreating(true);

    try {
      if (!userId) {
        toast.error("User ID is required");
        return;
      }

      // Create reservation
      await reservationsAPI.create({
        space_id: spaceIdNumber,
        user_id: userId,
        date_ymd: toISODate(selectedDate),
        hours: selectedHours,
        notes: "Web reservation",
      });

      // Success! Close modal, reload slots and clear selection
      setShowConfirmModal(false);
      await loadSlots(selectedDate);
      setSelectedHours([]);
      toast.success(`成功預約 ${selectedHours.length} 個時段！`);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to create reservation');
    } finally {
      setCreating(false);
    }
  };

  const handleCancelReservation = () => {
    setShowConfirmModal(false);
  };

  if (!user || !mounted) {
    return (
    <div className="flex flex-col bg-background text-foreground h-full">
      <LoadingOverlay />
    </div>
    );
  }
  const totalPrice = selectedHours.reduce((acc, hour) => acc + (slots?.find((slot) => slot.hour_0_23 === hour)?.price ?? 0), 0);
  
  return (
    <div className="flex flex-col bg-background text-foreground h-full">
      {loading || spaceLoading ? <LoadingOverlay /> : null}
      <header className="sticky top-0 z-10 backdrop-blur border-b border-border px-4 py-3 bg-background/90">
        <h1 className="text-base font-semibold">
          <div className="flex justify-between items-center gap-2">
            {spaceInfo?.name ??
              "Space Reservation"}
              {isAdmin && <LoadingButton className="px-2 py-1 text-xs rounded bg-primary text-primary-foreground" onClick={() => router.push(`/admin/${spaceId}`)}>管理</LoadingButton>}
          </div>
        </h1>
        <p className="text-sm opacity-70">{formatDateHeading(selectedDate)}</p>
        {spaceInfo && (
          <div className="mt-2 space-y-1">
            {spaceInfo.description && (
              <p className="text-xs opacity-70">{spaceInfo.description}</p>
            )}
            {spaceInfo.size && (
              <p className="text-sm font-medium">
                空間大小：{spaceInfo.size}坪
              </p>
            )}
            {spaceInfo.equipment && (
              <p className="text-sm font-medium">設備：{spaceInfo.equipment}</p>
            )}
            {spaceInfo.address && (
              <p className="text-sm font-medium">地址：{spaceInfo.address}</p>
            )}
            {spaceInfo.capacity && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-70">
                <span>容納人數：{spaceInfo.capacity} 人</span>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <section className="pt-2">
          <DaySelector selectedDate={selectedDate} onSelect={onSelectDay} />
        </section>

        <section>
            <HourSlots
              slots={slots}
              selectedHours={selectedHours}
              onToggle={toggleHour}
              error={slotLoadError}
            />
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
                {canInteractWithSlots ? "Select one or more hours" : (slotLoadError || "該日期尚未開放預約")}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              className="px-3 py-2 text-sm rounded border border-border disabled:opacity-50"
              onClick={clearSelection}
              disabled={selectedHours.length === 0 || creating || !isSpaceIdValid}
            >
              Clear
            </button>
            <button
              className="px-4 py-2 text-sm rounded bg-primary text-primary-foreground disabled:opacity-50"
              disabled={selectedHours.length === 0 || creating || !isSpaceIdValid || !canInteractWithSlots}
              onClick={handleReserve}
            >
              {creating ? "Reserving..." : "Reserve"}
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        user={user}
        open={showConfirmModal}
        spaceName={spaceInfo?.name || "Space"}
        date={new Intl.DateTimeFormat("zh-TW", {
          year: "numeric",
          month: "long",
          day: "numeric",
          weekday: "long",
        }).format(selectedDate)}
        price={totalPrice}
        selectedHours={selectedHours}
        onConfirm={handleConfirm}
        onCancel={handleCancelReservation}
        loading={creating}
      />
    </div>
  );
}
