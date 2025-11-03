"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "react-toastify";
import { reservationsAPI } from "@/lib/api";
import {ReservationSummary} from "@/lib/type";
import { formatDate, summarizeHours } from "@/lib/utils";
import Link from "next/link";
import { useLiff } from "@/store/LiffContext";
import LoadingOverlay from "../_components/Loading";

// Default user ID for demo (in production, use authenticated user)

export default function ReservationsPage() {
  const { loading: liffLoading, userId } = useLiff();
  const [reservations, setReservations] = useState<ReservationSummary[]>([]);
  const [loading, setLoading] = useState(true);


  const loadReservations = useCallback(async () => {
    setLoading(true);
    if (!userId) {
      toast.error("User ID is required");
      return;
    }
    try {
      const data = await reservationsAPI.list({ user_id: userId });
      setReservations(data);
    } catch (err: unknown) {
      toast.error((err as Error).message || '載入預約失敗');
      console.error('Failed to load reservations:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);
  useEffect(() => {
    if (!liffLoading && userId) {
      loadReservations();
    }
  }, [liffLoading, loadReservations, userId]);
  

  

  const handleCancelReservation = async (reservation: ReservationSummary) => {
    if (!confirm('確定要取消這個預約嗎？')) return;

    try {
      await reservationsAPI.delete(reservation.id, {
        space_id: reservation.space_id,
      });
      await loadReservations();
    } catch (err: unknown) {
      toast.error(`取消失敗: ${(err as Error).message || 'Unknown error'}`);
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
  // 顯示取消按鈕：僅當預約未付款且今天或未來日期（未過期）時
  const showCancelButton = (reservation: ReservationSummary) => {
    // unpaid: payment_status is 'pending'
    // not expired: date_ymd (yyy-mm-dd) >= today
    if (reservation.payment_status !== 'pending') return false;
    if (!reservation.date_ymd) return false;
    const today = new Date();
    const resDate = new Date(reservation.date_ymd);
    // zero out the time for both dates
    today.setHours(0,0,0,0);
    resDate.setHours(0,0,0,0);

    return resDate >= today;
  };

  return (
    <div className="flex flex-col bg-background text-foreground h-full">
      <header className="sticky top-0 z-10 backdrop-blur border-b border-border px-4 py-3 bg-background/90">
        <h1 className="text-base font-semibold">My Reservations</h1>
        <p className="text-sm opacity-70">Review your upcoming reservations</p>
      </header>

      <main className="flex-1 p-4 space-y-4">
        {loading ? (
          <div className="flex flex-col bg-background text-foreground h-full">
            <LoadingOverlay />
          </div>
        ) : reservations.length > 0 ? (
          reservations.map((reservation) => (
            <article
              key={reservation.id}
              className="rounded-lg border border-border bg-card text-card-foreground shadow-sm p-4 space-y-2"
            >
              <header className="flex justify-between items-center">
                <h2 className="text-sm font-semibold underline"><Link href={`/${reservation.space_id}`}>{reservation.space_name}</Link></h2>
              </header>
              <p className="text-sm">{formatDateSafe(reservation.date_ymd.split("T")[0])}</p>
              <p className="text-sm">
                <span className="font-medium">Hours:</span>{" "}
                {summarizeHours(reservation.hours)}
              </p>
              <p className="text-sm">
                <span className="font-medium">Total Price:</span>{" "}
                <span className="font-semibold">NT$ {reservation.total_price.toFixed(0)}</span>
              </p>
              <p className="text-sm">
                <span className="font-medium">Payment:</span>{" "}
                <span className={
                  reservation.payment_status === 'completed' ? 'text-green-600 font-semibold' :
                  reservation.payment_status === 'pending' ? 'text-yellow-600 font-semibold' :
                  reservation.payment_status === 'failed' ? 'text-red-600 font-semibold' :
                  reservation.payment_status === 'refunded' ? 'text-blue-600 font-semibold' : ''
                }>
                  {reservation.payment_status === 'completed' && 'Paid'}
                  {reservation.payment_status === 'pending' && 'Pending'}
                  {reservation.payment_status === 'failed' && 'Failed'}
                  {reservation.payment_status === 'refunded' && 'Refunded'}
                  {reservation.payment_status === 'n/a' && 'N/A'}
                </span>
              </p>
              {reservation.notes && (
                <p className="text-sm">
                  <span className="font-medium">Notes:</span> {reservation.notes}
                </p>
              )}
              <div className="flex gap-2 pt-2">
                {showCancelButton(reservation) && (
                  <button
                  onClick={() => handleCancelReservation(reservation)}
                  className="px-3 py-1.5 text-xs rounded border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors"
                  >
                    Cancel Reservation
                  </button>
                )}
              </div>
            </article>
          ))
        ) : (
          <p className="text-sm opacity-60">You have no reservations yet.</p>
        )}
      </main>


    </div>
  );
}
