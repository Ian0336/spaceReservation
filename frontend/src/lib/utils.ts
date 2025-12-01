// Utility functions for date formatting and conversion

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day);
}

export function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

export function summarizeHours(hours: number[]): string {
  const sorted = [...hours].sort((a, b) => a - b);
  const ranges: string[] = [];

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

export function formatDate(
  value: string,
  options?: Intl.DateTimeFormatOptions
): string {
  console.log(value)
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month ?? 1) - 1, day));
  console.log(date)
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatDateHeading(isoDate: string): string {
  return formatDate(isoDate, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function coerceNotes(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // convert Sunday=0 to 6
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d;
}