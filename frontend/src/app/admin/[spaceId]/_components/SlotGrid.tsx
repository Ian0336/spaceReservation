import { SlotInfo, TimeSlotStatus } from "@/lib/type";

type SlotGridProps = {
  slots: SlotInfo[];
  selectedHours: number[];
  activeHour: number | null;
  onSelect: (hour: number) => void;
  palette: Record<TimeSlotStatus, string>;
  statusLabel: Record<TimeSlotStatus, string>;
  formatHour: (hour: number) => string;
};

export default function SlotGrid({
  slots,
  selectedHours,
  activeHour,
  onSelect,
  palette,
  statusLabel,
  formatHour,
}: SlotGridProps) {
  const selectedSet = new Set(selectedHours);

  return (
    <div className="w-full">
      <div className="grid grid-flow-col grid-rows-6 auto-cols-fr gap-2">
        {slots.map((slot) => {
          const hasReservation = Boolean(slot.reservation);
          const isActive = activeHour === slot.hour;
          const isSelected = selectedSet.has(slot.hour);

          const baseClasses = [
            "relative",
            "rounded-lg",
            "border",
            "px-3",
            "py-3",
            "text-left",
            "text-xs",
            "transition-colors",
            "focus-visible:outline-none",
            "focus-visible:ring-2",
            "focus-visible:ring-primary",
            palette[slot.paymentStatus == "completed" ? "paid" : slot.status],
            hasReservation ? "cursor-pointer" : "cursor-pointer",
          ];

          if (isActive) {
            baseClasses.push("border-2", "border-primary");
          } else if (isSelected) {
            baseClasses.push("border-primary", "border-2", "border-primary/50");
          }

          return (
            <button
              key={slot.hour}
              type="button"
              aria-pressed={hasReservation ? undefined : isSelected}
              onClick={() => onSelect(slot.hour)}
              className={baseClasses.join(" ")}
            >
              <span className="block font-medium">{formatHour(slot.hour)}</span>
              <span className="block opacity-70">
                {statusLabel[slot.status]}
              </span>
              <span className="block mt-1 text-[10px] font-semibold">
                NT$ {slot.price.toFixed(0)}
              </span>
              {isSelected ? (
                <span className="absolute right-2 top-2 inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                  ✓
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
