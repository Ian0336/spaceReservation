import { FormEvent, useEffect, useState } from "react";
import { toast } from "react-toastify";
import PortalModal from "@/app/_components/PortalModal";

type AddDateModalProps = {
  open: boolean;
  existingDates: string[];
  defaultDate: string;
  onClose: () => void;
  onSubmit: (dates: string[], blockedHours: number[]) => void;
};

const hours = Array.from({ length: 24 }, (_, index) => index);
const BLOCKED_HOURS_STORAGE_KEY = "adminBlockedHours";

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
  const [dateInputs, setDateInputs] = useState<string[]>([defaultDate]);
  const [blocked, setBlocked] = useState<number[]>([]);

  useEffect(() => {
    if (open) {
      setDateInputs([defaultDate]);
      try {
        const saved = window.localStorage.getItem(BLOCKED_HOURS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as number[];
          if (Array.isArray(parsed)) {
            setBlocked(parsed);
            return;
          }
        }
      } catch (err) {
        console.warn("Failed to restore blocked hours from localStorage", err);
      }
      setBlocked([]);
    }
  }, [defaultDate, open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    try {
      window.localStorage.setItem(
        BLOCKED_HOURS_STORAGE_KEY,
        JSON.stringify(blocked),
      );
    } catch (err) {
      console.warn("Failed to persist blocked hours", err);
    }
  }, [blocked, open]);

  const toggleHour = (hour: number) => {
    setBlocked((prev) =>
      prev.includes(hour)
        ? prev.filter((value) => value !== hour)
        : [...prev, hour].sort((a, b) => a - b),
    );
  };

  const updateDateInput = (index: number, value: string) => {
    setDateInputs((prev) =>
      prev.map((date, idx) => (idx === index ? value : date)),
    );
  };

  const addDateField = () => {
    setDateInputs((prev) => [...prev, ""]);
  };

  const removeDateField = (index: number) => {
    setDateInputs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedDates = dateInputs
      .map((date) => date.trim())
      .filter((date) => date.length > 0);

    if (normalizedDates.length === 0) {
      toast.error("請至少新增一個日期");
      return;
    }

    const duplicates = normalizedDates.filter(
      (date, index) => normalizedDates.indexOf(date) !== index,
    );
    if (duplicates.length > 0) {
      toast.error(`日期重複：${Array.from(new Set(duplicates)).join("、")}`);
      return;
    }

    const conflicts = normalizedDates.filter((date) =>
      existingDates.includes(date),
    );
    if (conflicts.length > 0) {
      toast.error(`以下日期已存在：${conflicts.join("、")}`);
      return;
    }

    onSubmit(normalizedDates, blocked);
  };

  return (
    <PortalModal open={open} onClose={onClose}>
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">新增可預約日期</h2>
        <button
          type="button"
          className="text-xs uppercase tracking-wide"
          onClick={onClose}
        >
          X
        </button>
      </header>

      <form onSubmit={handleSubmit} className="max-h-[70vh] overflow-y-auto px-4 py-4 space-y-4 text-sm">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-medium uppercase tracking-wide">
              日期
            </label>
            <button
              type="button"
              onClick={addDateField}
              className="text-xs font-semibold uppercase tracking-wide text-primary underline"
            >
              新增日期欄位
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            可一次建立多個日期，封鎖時段將套用於所有選取日期。
          </p>
          <div className="space-y-2">
            {dateInputs.map((date, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="date"
                  className="w-full rounded border border-border bg-background px-3 py-2"
                  value={date}
                  onChange={(event) => updateDateInput(index, event.target.value)}
                />
                {dateInputs.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeDateField(index)}
                    className="rounded border border-border px-3 py-2 text-xs uppercase tracking-wide"
                  >
                    移除
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide">
              要封鎖的時段
            </div>
            <p className="text-xs opacity-60">
              選取後該時段將標記為不可預約。
            </p>
            <p className="text-xs text-muted-foreground">
              封鎖時段會記錄在瀏覽器內，下次開啟會自動帶入。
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
