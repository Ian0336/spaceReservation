import Link from "next/link";

type Reservation = {
  id: string;
  space: string;
  date: string; // ISO yyyy-mm-dd
  hours: number[];
};

const mockReservations: Reservation[] = [
  {
    id: "res-001",
    space: "Main Hall",
    date: "2024-05-21",
    hours: [9, 10, 11],
  },
  {
    id: "res-002",
    space: "Meeting Room B",
    date: "2024-05-24",
    hours: [13, 14],
  },
  {
    id: "res-003",
    space: "Studio 3",
    date: "2024-06-02",
    hours: [18, 19, 20, 21],
  },
];

function formatDate(value: string): string {
  const date = new Date(value);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

function summarizeHours(hours: number[]): string {
  const ranges: string[] = [];
  const sorted = [...hours].sort((a, b) => a - b);

  for (let i = 0; i < sorted.length; ) {
    const start = sorted[i];
    let end = start;

    while (i + 1 < sorted.length && sorted[i + 1] === end + 1) {
      i += 1;
      end = sorted[i];
    }

    if (start === end) {
      ranges.push(formatHour(start));
    } else {
      ranges.push(`${formatHour(start)} - ${formatHour(end + 1)}`);
    }
    i += 1;
  }

  return ranges.join(", ");
}

export default function ReservationsPage() {
  const reservations = mockReservations;

  return (
    <div className="flex flex-col bg-background text-foreground h-full">
      <header className="sticky top-0 z-10 backdrop-blur border-b border-border px-4 py-3 bg-background/90">
        <h1 className="text-base font-semibold">My Reservations</h1>
        <p className="text-sm opacity-70">Review your upcoming reservations</p>
      </header>

      <main className="flex-1 p-4 space-y-4">
        {reservations.length > 0 ? (
          reservations.map((reservation) => (
            <article
              key={reservation.id}
              className="rounded-lg border border-border bg-card text-card-foreground shadow-sm p-4 space-y-2"
            >
              <header className="flex justify-between items-center">
                <h2 className="text-sm font-semibold">{reservation.space}</h2>
                <span className="text-xs opacity-70">#{reservation.id}</span>
              </header>
              <p className="text-sm">{formatDate(reservation.date)}</p>
              <p className="text-sm">
                <span className="font-medium">Hours:</span>{" "}
                {summarizeHours(reservation.hours)}
              </p>
            </article>
          ))
        ) : (
          <p className="text-sm opacity-60">You have no reservations yet.</p>
        )}
      </main>

      <footer className="sticky bottom-0 z-10 backdrop-blur border-t border-border px-4 py-3 bg-background/90">
        <Link className="text-sm underline" href="/">
          返回預約頁面
        </Link>
      </footer>
    </div>
  );
}
