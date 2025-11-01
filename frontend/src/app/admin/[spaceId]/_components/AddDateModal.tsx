import { FormEvent, useEffect, useState } from "react";
import { toast } from "react-toastify";
import PortalModal from "@/app/_components/PortalModal";

type AddDateModalProps = {
  open: boolean;
  existingDates: string[];
  defaultDate: string;
  onClose: () => void;
  onSubmit: (dates: string[], blockedHours: number[], prices: Record<number, number>) => void;
};

const hours = Array.from({ length: 24 }, (_, index) => index);
const BLOCKED_HOURS_STORAGE_KEY = "adminBlockedHours";
const HOUR_PRICES_STORAGE_KEY = "adminHourPrices";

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
  const [hourPrices, setHourPrices] = useState<Record<number, string>>({});

  useEffect(() => {
    if (open) {
      setDateInputs([defaultDate]);
      try {
        const savedBlocked = window.localStorage.getItem(BLOCKED_HOURS_STORAGE_KEY);
        if (savedBlocked) {
          const parsed = JSON.parse(savedBlocked) as number[];
          if (Array.isArray(parsed)) {
            setBlocked(parsed);
          }
        }
        
        const savedPrices = window.localStorage.getItem(HOUR_PRICES_STORAGE_KEY);
        if (savedPrices) {
          const parsed = JSON.parse(savedPrices) as Record<number, string>;
          if (parsed && typeof parsed === 'object') {
            setHourPrices(parsed);
          }
        }
      } catch (err) {
        console.warn("Failed to restore settings from localStorage", err);
      }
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
      window.localStorage.setItem(
        HOUR_PRICES_STORAGE_KEY,
        JSON.stringify(hourPrices),
      );
    } catch (err) {
      console.warn("Failed to persist settings", err);
    }
  }, [blocked, hourPrices, open]);

  const toggleHour = (hour: number) => {
    setBlocked((prev) =>
      prev.includes(hour)
        ? prev.filter((value) => value !== hour)
        : [...prev, hour].sort((a, b) => a - b),
    );
  };

  const updateHourPrice = (hour: number, value: string) => {
    setHourPrices((prev) => {
      if (value === "") {
        const updated = { ...prev };
        delete updated[hour];
        return updated;
      }
      return { ...prev, [hour]: value };
    });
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

    // Validate and convert prices and check if all hours have a price
    for (let hour = 0; hour < 24; hour++) {
      if (!hourPrices[hour]) {
        toast.error(`時段 ${formatHour(hour)} 的價格無效`);
        return;
      }
    }
    const validatedPrices: Record<number, number> = {};
    for (const [hourStr, priceStr] of Object.entries(hourPrices)) {
      const hour = parseInt(hourStr);
      const price = parseFloat(priceStr);
      if (isNaN(price) || price < 0) {
        toast.error(`時段 ${formatHour(hour)} 的價格無效`);
        return;
      }
      validatedPrices[hour] = price;
    }
    console.log(validatedPrices);

    onSubmit(normalizedDates, blocked, validatedPrices);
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
              時段設定
            </div>
            <p className="text-xs opacity-60">
              點擊時段可封鎖（不可預約），輸入價格則顯示給使用者。
            </p>
            <p className="text-xs text-muted-foreground">
              設定會記錄在瀏覽器內，下次開啟會自動帶入。
            </p>
          </div>
          <div className="grid grid-flow-col grid-rows-6 auto-cols-fr gap-2">
            {hours.map((hour) => {
              const isBlocked = blocked.includes(hour);
              const priceValue = hourPrices[hour] || "";
              return (
                <div
                  key={hour}
                  className="flex flex-col gap-1"
                >
                  <button
                    type="button"
                    onClick={() => toggleHour(hour)}
                    className={`rounded border px-2 py-1.5 text-xs transition-colors ${isBlocked ? "bg-foreground text-background" : "bg-card text-foreground"}`}
                  >
                    {formatHour(hour)}
                  </button>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    placeholder="價格"
                    className="w-full rounded border border-border bg-background px-1.5 py-1 text-xs"
                    value={priceValue}
                    onChange={(e) => updateHourPrice(hour, e.target.value)}
                    disabled={isBlocked}
                  />
                </div>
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
