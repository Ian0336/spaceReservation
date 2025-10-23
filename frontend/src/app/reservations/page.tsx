"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { reservationsAPI, type ReservationSummary } from "@/lib/api";
import { formatDate, summarizeHours } from "@/lib/utils";

// Default user ID for demo (in production, use authenticated user)
const DEFAULT_USER_ID = 1;

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<ReservationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReservations();
  }, []);

  const loadReservations = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await reservationsAPI.list({ user_id: DEFAULT_USER_ID });
      setReservations(data);
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to load reservations');
      console.error('Failed to load reservations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelReservation = async (reservationRef: string) => {
    if (!confirm('確定要取消這個預約嗎？')) return;

    try {
      await reservationsAPI.delete(reservationRef);
      // Reload reservations
      await loadReservations();
      alert('預約已取消');
    } catch (err: unknown) {
      alert(`取消失敗: ${(err as Error).message || 'Unknown error'}`);
      console.error('Failed to cancel reservation:', err);
    }
  };

  const formatDateSafe = (value?: string) => {
    if (!value) {
      return "日期未提供";
    }
    try {
      return formatDate(value);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to format date.";
      console.warn(`Failed to format reservation date "${value}": ${message}`);
      return value;
    }
  };

  return (
    <div className="flex flex-col bg-background text-foreground h-full">
      <header className="sticky top-0 z-10 backdrop-blur border-b border-border px-4 py-3 bg-background/90">
        <h1 className="text-base font-semibold">My Reservations</h1>
        <p className="text-sm opacity-70">Review your upcoming reservations</p>
      </header>

      <main className="flex-1 p-4 space-y-4">
        {error && (
          <div className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center text-sm opacity-60 py-8">Loading reservations...</div>
        ) : reservations.length > 0 ? (
          reservations.map((reservation) => (
            <article
              key={reservation.reservation_ref}
              className="rounded-lg border border-border bg-card text-card-foreground shadow-sm p-4 space-y-2"
            >
              <header className="flex justify-between items-center">
                <h2 className="text-sm font-semibold">{reservation.space_name}</h2>
                <span className="text-xs opacity-70">#{reservation.reservation_ref}</span>
              </header>
              <p className="text-sm">{formatDateSafe(reservation.date_ymd)}</p>
              <p className="text-sm">
                <span className="font-medium">Hours:</span>{" "}
                {summarizeHours(reservation.hours)}
              </p>
              {reservation.notes && (
                <p className="text-sm">
                  <span className="font-medium">Notes:</span> {reservation.notes}
                </p>
              )}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => handleCancelReservation(reservation.reservation_ref)}
                  className="px-3 py-1.5 text-xs rounded border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors"
                >
                  Cancel Reservation
                </button>
              </div>
            </article>
          ))
        ) : (
          <p className="text-sm opacity-60">You have no reservations yet.</p>
        )}
      </main>

      <footer className="sticky bottom-0 z-10 backdrop-blur border-t border-border px-4 py-3 bg-background/90">
        <Link className="text-sm underline" href="/">
          返回預約頁面
        </Link>
      </footer>
    </div>
  );
}
