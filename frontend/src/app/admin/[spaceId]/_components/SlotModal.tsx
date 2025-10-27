import { FormEvent } from "react";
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
  onCreate: (event: FormEvent<HTMLFormElement>) => void;
  onRelease: () => void;
  onDeleteReservation: () => void;
  onToggleBlocked: () => void;
};

function ReservationForm({
  formState,
  onChange,
  onSubmit,
  submitLabel,
  onSecondary,
  secondaryLabel,
  onDeleteReservation,
  deleteLabel,
}: {
  formState: ReservationFormState;
  onChange: (field: keyof ReservationFormState, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  onSecondary?: () => void;
  secondaryLabel?: string;
  onDeleteReservation?: () => void;
  deleteLabel?: string;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1">
        <label className="text-xs font-medium uppercase tracking-wide">
          付款狀態
        </label>
        <select
          className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
          value={formState.paymentStatus || 'n/a'}
          onChange={(event) => onChange("paymentStatus", event.target.value)}
        >
          {/* <option value="n/a">不適用</option> */}
          <option value="pending">待付款</option>
          <option value="completed">已付款</option>
          {/* <option value="failed">付款失敗</option> */}
          {/* <option value="refunded">已退款</option> */}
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
          {submitLabel}
        </button>
        <div className="flex flex-wrap gap-2">
          {onSecondary && secondaryLabel ? (
            <button
              type="button"
              onClick={onSecondary}
              className="rounded border border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide"
            >
              {secondaryLabel}
            </button>
          ) : null}
          {onDeleteReservation && deleteLabel ? (
            <button
              type="button"
              onClick={onDeleteReservation}
              className="rounded border border-destructive px-4 py-2 text-xs font-semibold uppercase tracking-wide text-destructive hover:bg-destructive hover:text-destructive-foreground transition"
            >
              {deleteLabel}
            </button>
          ) : null}
        </div>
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
  onCreate,
  onRelease,
  onDeleteReservation,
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
              <>
                <div className="rounded border border-border bg-background p-3 text-xs space-y-1">
                  <div>預約編號：{reservation.id}</div>
                  <div>空間名稱：{reservation.space}</div>
                  <div>預約者：{reservation.contactName}</div>
                  <div>聯絡 Email：{reservation.contactEmail}</div>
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

                <ReservationForm
                  formState={formState}
                  onChange={onChange}
                  onSubmit={onSave}
                  submitLabel="更新預約"
                  onSecondary={onRelease}
                  secondaryLabel="釋出此時段"
                  onDeleteReservation={onDeleteReservation}
                  deleteLabel="取消整筆預約"
                />
              </>
            ) : (
              <ReservationForm
                formState={formState}
                onChange={onChange}
                onSubmit={onCreate}
                submitLabel="建立預約"
                onSecondary={onToggleBlocked}
                secondaryLabel={
                  slot.status === "blocked" ? "解除暫停" : "標記為暫停"
                }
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
