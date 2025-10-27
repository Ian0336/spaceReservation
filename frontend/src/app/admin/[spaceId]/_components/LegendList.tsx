import { TimeSlotStatus } from "@/lib/type";

type LegendItem = {
  status: TimeSlotStatus;
  label: string;
};

type LegendListProps = {
  items: LegendItem[];
  palette: Record<TimeSlotStatus, string>;
};

export default function LegendList({ items, palette }: LegendListProps) {
  return (
    <div className="flex flex-wrap gap-3 text-xs">
      {items.map((item) => (
        <div key={item.status} className="flex items-center gap-2">
          <span
            aria-hidden
            className={`inline-block h-3 w-3 rounded border ${palette[item.status]}`}
          />
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}
