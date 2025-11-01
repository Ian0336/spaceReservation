import { FormEvent, useState } from "react";
import { ReservationFormState, SlotInfo, TimeSlotStatus } from "@/lib/type";
import PortalModal from "../../../_components/PortalModal";

type SlotModalProps = {
  open: boolean;
  slot?: SlotInfo;
  title: string;
  formState: ReservationFormState;
  statusLabel: Record<TimeSlotStatus, string>;
  summarizeHours: (hours: number[]) => string;
  onClose: () => void;
  onChange: (field: keyof ReservationFormState, value: string) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onRelease: () => void;
  onDeleteReservation: () => void;
  onUpdatePrice: (price: number) => void;
  onToggleBlocked: () => void;
};

// Component for editing reservation details (payment status, notes)
function ReservationDetailsForm({
  formState,
  onChange,
  onSubmit,
  onRelease,
  onDeleteReservation,
}: {
  formState: ReservationFormState;
  onChange: (field: keyof ReservationFormState, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onRelease: () => void;
  onDeleteReservation: () => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1">
        <label className="text-xs font-medium uppercase tracking-wide">
          付款狀態
        </label>
        <select
          className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
          value={formState.paymentStatus || 'pending'}
          onChange={(event) => onChange("paymentStatus", event.target.value)}
        >
          <option value="pending">待付款</option>
          <option value="completed">已付款</option>
        </select>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium uppercase tracking-wide">
          備註
        </label>
        <textarea
          rows={3}
          className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
          value={formState.notes}
          onChange={(event) => onChange("notes", event.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2 justify-between">
        <button
          type="submit"
          className="rounded bg-primary px-4 py-2 text-xs font-semibold uppercase tracking-wide text-primary-foreground"
        >
          更新預約
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRelease}
            className="rounded border border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide"
          >
            釋出此時段
          </button>
          <button
            type="button"
            onClick={onDeleteReservation}
            className="rounded border border-destructive px-4 py-2 text-xs font-semibold uppercase tracking-wide text-destructive hover:bg-destructive hover:text-destructive-foreground transition"
          >
            取消整筆預約
          </button>
        </div>
      </div>
    </form>
  );
}

// Component for editing slot price when no reservation
function PriceEditForm({
  initialPrice,
  slotStatus,
  onUpdatePrice,
  onToggleBlocked,
}: {
  initialPrice: number;
  slotStatus: TimeSlotStatus;
  onUpdatePrice: (price: number) => void;
  onToggleBlocked: () => void;
}) {
  const [price, setPrice] = useState(initialPrice);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onUpdatePrice(price);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1">
        <label className="text-xs font-medium uppercase tracking-wide">
          時段價格
        </label>
        <input
          type="number"
          min="0"
          step="100"
          className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
          value={price}
          onChange={(event) => setPrice(parseFloat(event.target.value) || 0)}
        />
      </div>

      <div className="flex flex-wrap gap-2 justify-between">
        <button
          type="submit"
          className="rounded bg-primary px-4 py-2 text-xs font-semibold uppercase tracking-wide text-primary-foreground"
        >
          更新價格
        </button>
        <button
          type="button"
          onClick={onToggleBlocked}
          className="rounded border border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide"
        >
          {slotStatus === "blocked" ? "解除封鎖" : "封鎖時段"}
        </button>
      </div>
    </form>
  );
}

export default function SlotModal({
  open,
  slot,
  title,
  formState,
  statusLabel,
  summarizeHours,
  onClose,
  onChange,
  onSave,
  onRelease,
  onDeleteReservation,
  onUpdatePrice,
  onToggleBlocked,
}: SlotModalProps) {
  const reservation = slot?.reservation;

  return (
    <PortalModal open={open} onClose={onClose}>
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <button
          type="button"
          className="text-xs uppercase tracking-wide"
          onClick={onClose}
        >
          X
        </button>
      </header>

      <div className="max-h-[70vh] overflow-y-auto px-4 py-4 text-sm">
        {slot ? (
          <div className="space-y-4">
            <div className="text-xs font-medium uppercase tracking-wide">
              目前狀態：{statusLabel[slot.status]}
            </div>
            

            {reservation ? (
              // 有預約：顯示預約詳情
              <>
                <div className="rounded border border-border bg-background p-3 text-xs space-y-1">
                  <div>預約編號：{reservation.id}</div>
                  <div>空間名稱：{reservation.space}</div>
                  <div>預約者：{reservation.contactName}</div>
                  <div>聯絡 Email：{reservation.contactEmail}</div>
                  <div>預約總價：{reservation.totalPrice?.toFixed(0)}</div>
                  <div>
                    涵蓋時段：{summarizeHours(reservation.hours)}
                  </div>
                  {reservation.paymentStatus && reservation.paymentStatus !== 'n/a' && (
                    <div>
                      付款狀態：
                      <span className={
                        reservation.paymentStatus === 'completed' ? 'text-green-600 font-semibold' :
                        reservation.paymentStatus === 'pending' ? 'text-yellow-600 font-semibold' :
                        reservation.paymentStatus === 'failed' ? 'text-red-600 font-semibold' :
                        reservation.paymentStatus === 'refunded' ? 'text-blue-600 font-semibold' : ''
                      }>
                        {reservation.paymentStatus === 'completed' && '已付款'}
                        {reservation.paymentStatus === 'pending' && '待付款'}
                        {reservation.paymentStatus === 'failed' && '付款失敗'}
                        {reservation.paymentStatus === 'refunded' && '已退款'}
                      </span>
                    </div>
                  )}
                  {reservation.notes ? (
                    <div>備註：{reservation.notes}</div>
                  ) : null}
                </div>

                <ReservationDetailsForm
                  formState={formState}
                  onChange={onChange}
                  onSubmit={onSave}
                  onRelease={onRelease}
                  onDeleteReservation={onDeleteReservation}
                />
              </>
            ) : (
              // 沒有預約：顯示價格編輯
              <PriceEditForm
                initialPrice={slot.price}
                slotStatus={slot.status}
                onUpdatePrice={onUpdatePrice}
                onToggleBlocked={onToggleBlocked}
              />
            )}
          </div>
        ) : (
          <p className="text-xs opacity-60">請先選擇欲管理的時段。</p>
        )}
      </div>
    </PortalModal>
  );
}
