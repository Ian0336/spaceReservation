import { SlotInfo, TimeSlotStatus } from "../types";

type SlotGridProps = {
  slots: SlotInfo[];
  selectedHour: number | null;
  onSelect: (hour: number) => void;
  palette: Record<TimeSlotStatus, string>;
  statusLabel: Record<TimeSlotStatus, string>;
  formatHour: (hour: number) => string;
};

export default function SlotGrid({
  slots,
  selectedHour,
  onSelect,
  palette,
  statusLabel,
  formatHour,
}: SlotGridProps) {
  return (
    <div className="w-full">
      <div className="grid grid-flow-col grid-rows-6 auto-cols-fr gap-2">
        {slots.map((slot) => {
          const isSelected = slot.hour === selectedHour;
          return (
            <button
              key={slot.hour}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(slot.hour)}
              className={`rounded-lg border px-3 py-3 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${palette[slot.status]} ${
                isSelected ? "ring-2 ring-primary" : ""
              }`}
            >
              <span className="block font-medium">{formatHour(slot.hour)}</span>
              <span className="block opacity-70">
                {statusLabel[slot.status]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
