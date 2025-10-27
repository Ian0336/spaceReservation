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
  statusLabel,
  onSecondary,
  secondaryLabel,
}: {
  formState: ReservationFormState;
  onChange: (field: keyof ReservationFormState, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  statusLabel: Record<TimeSlotStatus, string>;
  onSecondary?: () => void;
  secondaryLabel?: string;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1">
        <label className="text-xs font-medium uppercase tracking-wide">
          空間名稱
        </label>
        <input
          required
          className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
          value={formState.space}
          onChange={(event) => onChange("space", event.target.value)}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium uppercase tracking-wide">
          預約者姓名
        </label>
        <input
          required
          className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
          value={formState.contactName}
          onChange={(event) => onChange("contactName", event.target.value)}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium uppercase tracking-wide">
          聯絡 Email
        </label>
        <input
          required
          type="email"
          className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
          value={formState.contactEmail}
          onChange={(event) => onChange("contactEmail", event.target.value)}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium uppercase tracking-wide">
          預約狀態
        </label>
        <select
          className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
          value={formState.status}
          onChange={(event) => onChange("status", event.target.value)}
        >
          <option value="confirmed">{statusLabel.reserved}</option>
          <option value="cancelled">{statusLabel.cancelled}</option>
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

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="rounded bg-primary px-4 py-2 text-xs font-semibold uppercase tracking-wide text-primary-foreground"
        >
          {submitLabel}
        </button>
        {onSecondary && secondaryLabel ? (
          <button
            type="button"
            onClick={onSecondary}
            className="rounded border border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide"
          >
            {secondaryLabel}
          </button>
        ) : null}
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
                  {reservation.notes ? (
                    <div>備註：{reservation.notes}</div>
                  ) : null}
                </div>

                <ReservationForm
                  formState={formState}
                  onChange={onChange}
                  onSubmit={onSave}
                  submitLabel="更新預約"
                  statusLabel={statusLabel}
                  onSecondary={onRelease}
                  secondaryLabel="釋出此時段"
                />
                <div className="flex mt-2">
                  <button
                    type="button"
                    onClick={onDeleteReservation}
                    className="rounded border border-destructive px-4 py-2 text-xs font-semibold uppercase tracking-wide text-destructive hover:bg-destructive hover:text-destructive-foreground transition"
                  >
                    取消整筆預約
                  </button>
                </div>
              </>
            ) : (
              <ReservationForm
                formState={formState}
                onChange={onChange}
                onSubmit={onCreate}
                submitLabel="建立預約"
                statusLabel={statusLabel}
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
