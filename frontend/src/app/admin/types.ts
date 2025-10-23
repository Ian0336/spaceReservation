export type ReservationStatus = "confirmed" | "cancelled";

export type TimeSlotStatus = "available" | "reserved" | "cancelled" | "blocked";

export type Reservation = {
  id: string;
  space: string;
  date: string; // ISO yyyy-mm-dd
  hours: number[];
  status: ReservationStatus;
  contactName: string;
  contactEmail: string;
  notes?: string;
};

export type SlotInfo = {
  hour: number;
  status: TimeSlotStatus;
  slotId?: number;
  reservation?: Reservation;
};

export type ReservationFormState = {
  space: string;
  contactName: string;
  contactEmail: string;
  notes: string;
  status: ReservationStatus;
};
