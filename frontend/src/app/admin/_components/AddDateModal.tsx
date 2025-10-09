import { FormEvent, useEffect, useState } from "react";
import PortalModal from "./PortalModal";

type AddDateModalProps = {
  open: boolean;
  existingDates: string[];
  defaultDate: string;
  onClose: () => void;
  onSubmit: (date: string, blockedHours: number[]) => void;
};

const hours = Array.from({ length: 24 }, (_, index) => index);

function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

export default function AddDateModal({
  open,
  existingDates,
  defaultDate,
  onClose,
  onSubmit,
}: AddDateModalProps) {
  const [dateInput, setDateInput] = useState(defaultDate);
  const [blocked, setBlocked] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDateInput(defaultDate);
      setBlocked([]);
      setError(null);
    }
  }, [defaultDate, open]);

  const toggleHour = (hour: number) => {
    setBlocked((prev) =>
      prev.includes(hour)
        ? prev.filter((value) => value !== hour)
        : [...prev, hour].sort((a, b) => a - b),
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dateInput) {
      setError("請選擇日期");
      return;
    }

    if (existingDates.includes(dateInput)) {
      setError("此日期已存在");
      return;
    }

    onSubmit(dateInput, blocked);
  };

  return (
    <PortalModal open={open} onClose={onClose}>
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">新增可預約日期</h2>
        <button
          type="button"
          className="text-xs uppercase tracking-wide underline"
          onClick={onClose}
        >
          X
        </button>
      </header>

      <form onSubmit={handleSubmit} className="max-h-[70vh] overflow-y-auto px-4 py-4 space-y-4 text-sm">
        <div className="space-y-1">
          <label className="text-xs font-medium uppercase tracking-wide">
            日期
          </label>
          <input
            type="date"
            className="w-full rounded border border-border bg-background px-3 py-2"
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide">
              要封鎖的時段
            </div>
            <p className="text-xs opacity-60">
              選取後該時段將標記為不可預約。
            </p>
          </div>
          <div className="grid grid-flow-col grid-rows-6 auto-cols-fr gap-2">
            {hours.map((hour) => {
              const active = blocked.includes(hour);
              return (
                <button
                  key={hour}
                  type="button"
                  onClick={() => toggleHour(hour)}
                  className={`rounded border px-2 py-2 text-xs transition-colors ${active ? "bg-foreground text-background" : "bg-card text-foreground"}`}
                >
                  {formatHour(hour)}
                </button>
              );
            })}
          </div>
        </div>

        {error ? <p className="text-xs text-destructive">{error}</p> : null}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide"
          >
            取消
          </button>
          <button
            type="submit"
            className="rounded bg-primary px-4 py-2 text-xs font-semibold uppercase tracking-wide text-primary-foreground"
          >
            新增
          </button>
        </div>
      </form>
    </PortalModal>
  );
}
