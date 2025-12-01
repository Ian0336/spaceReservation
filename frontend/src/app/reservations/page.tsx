"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "react-toastify";
import { reservationsAPI, spacesAPI } from "@/lib/api";
import {ReservationSummary, Space} from "@/lib/type";
import { formatDate, summarizeHours } from "@/lib/utils";
import Link from "next/link";
import { useLiff } from "@/store/LiffContext";
import LoadingOverlay from "../_components/Loading";
import PaymentInfoModal from "../_components/PaymentInfoModal";

// Default user ID for demo (in production, use authenticated user)

export default function ReservationsPage() {
  const { loading: liffLoading, userId } = useLiff();
  const [reservations, setReservations] = useState<ReservationSummary[]>([]);
  const [spaces, setSpaces] = useState<Map<number, Space>>(new Map());
  const [loading, setLoading] = useState(true);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedSpace, setSelectedSpace] = useState<Space | null>(null);
  const [selectedReservation, setSelectedReservation] = useState<ReservationSummary | null>(null);


  const loadReservations = useCallback(async () => {
    setLoading(true);
    if (!userId) {
      toast.error("需要提供使用者 ID");
      return;
    }
    try {
      const data = await reservationsAPI.list({ user_id: userId });
      setReservations(data);

      // Load space details for payment info
      const spaceIds = Array.from(new Set(data.map(r => r.space_id)));
      const spacePromises = spaceIds.map(id => spacesAPI.get(id));
      const spacesData = await Promise.all(spacePromises);
      const spacesMap = new Map<number, Space>();
      spacesData.forEach(space => {
        spacesMap.set(space.id, space);
      });
      setSpaces(spacesMap);
    } catch (err: unknown) {
      toast.error((err as Error).message || '載入預約失敗');
      console.error('載入預約失敗：', err);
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
      toast.success("預約已取消");
    } catch (err: unknown) {
      toast.error(`取消失敗: ${(err as Error).message || '未知錯誤'}`);
      console.error('取消預約失敗：', err);
    }
  };

  const handleShowPaymentInfo = (reservation: ReservationSummary) => {
    const space = spaces.get(reservation.space_id);
    if (space) {
      setSelectedSpace(space);
      setSelectedReservation(reservation);
      setPaymentModalOpen(true);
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
        err instanceof Error ? err.message : "無法格式化日期。";
      console.warn(`格式化預約日期 "${value}" 時發生錯誤：${message}`);
      return value;
    }
  };
  // 顯示取消按鈕：僅當預約未付款且今天或未來日期（未過期）時
  const showButton = (reservation: ReservationSummary) => {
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
        <h1 className="text-base font-semibold">我的預約</h1>
        <p className="text-sm opacity-70">查看您即將到來的預約</p>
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
                <span className="font-medium">預約時段：</span>{" "}
                {summarizeHours(reservation.hours)}
              </p>
              <p className="text-sm">
                <span className="font-medium">總金額：</span>{" "}
                <span className="font-semibold">NT$ {reservation.total_price.toFixed(0)}</span>
              </p>
              <p className="text-sm">
                <span className="font-medium">付款狀態：</span>{" "}
                <span className={
                  reservation.payment_status === 'completed' ? 'text-green-600 font-semibold' :
                  reservation.payment_status === 'pending' ? 'text-yellow-600 font-semibold' :
                  reservation.payment_status === 'failed' ? 'text-red-600 font-semibold' :
                  reservation.payment_status === 'refunded' ? 'text-blue-600 font-semibold' : ''
                }>
                  {reservation.payment_status === 'completed' && '已付款'}
                  {reservation.payment_status === 'pending' && '待付款'}
                  {reservation.payment_status === 'failed' && '付款失敗'}
                  {reservation.payment_status === 'refunded' && '已退款'}
                  {reservation.payment_status === 'n/a' && '不適用'}
                </span>
              </p>
              {reservation.notes && (
                <p className="text-sm">
                  <span className="font-medium">備註：</span> {reservation.notes}
                </p>
              )}
              
               {showButton(reservation) && (
                   <div className="flex justify-between items-center gap-2 pt-2">
                  {/* Payment Info Button - Left/Center */}
                  <button
                    onClick={() => handleShowPaymentInfo(reservation)}
                    className="px-4 py-2 text-sm rounded bg-green-600 text-white hover:bg-green-700 transition-colors font-medium"
                  >
                    付款資訊
                  </button>
                
                {/* Cancel Button - Right, less prominent */}
                <button
                    onClick={() => handleCancelReservation(reservation)}
                    className="px-3 py-1.5 text-xs rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    取消
                  </button>
                </div>
              )}
            </article>
          ))
        ) : (
          <p className="text-sm opacity-60">您目前沒有任何預約。</p>
        )}
      </main>

      {/* Payment Info Modal */}
      {selectedSpace && selectedReservation && (
        <PaymentInfoModal
          open={paymentModalOpen}
          onClose={() => setPaymentModalOpen(false)}
          paymentInfo={selectedSpace.payment_info || ""}
          spaceName={selectedSpace.name}
          date={selectedReservation.date_ymd}
          hours={selectedReservation.hours}
          totalPrice={selectedReservation.total_price}
        />
      )}
    </div>
  );
}
