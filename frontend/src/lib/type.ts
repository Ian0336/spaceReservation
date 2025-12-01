// Types matching backend models
export interface Space {
  id: number;
  name: string;
  timezone: string;
  is_active: boolean;
  address?: string;
  capacity?: number;
  size?: string;
  description?: string;
  equipment?: string;
  payment_info?: string;
  meta?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  meta?: string;
  picture_url?: string;
  created_at: string;
  updated_at: string;
}

export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded' | 'n/a';

export type ReservationStatus = 'unsent' | 'processing' | 'sent' | 'cancelled';

export interface TimeSlot {
  id: number;
  space_id: number;
  date_ymd: string;
  hour_0_23: number;
  timezone: string;
  status: 'available' | 'reserved' | 'blocked';
  price: number;
  reservation_id?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface TimeSlotWithDetails extends TimeSlot {
  space_name?: string;
  user_name?: string;
  user_email?: string;
  user_phone?: string;
}

export interface ReservationSummary {
  id: number;
  space_id: number;
  space_name: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_phone?: string;
  status: ReservationStatus;
  payment_status: PaymentStatus;
  notes?: string;
  date_ymd: string;
  hours: number[];
  total_price: number;
  created_at: string;
  updated_at: string;
}

export interface CreateSlotsRequest {
  space_id: number;
  date_ymd: string;
  timezone?: string;
  blocked_hours?: number[];
  prices: number[]; // Array of 24 prices, one for each hour (0-23), required
}

export interface CreateReservationRequest {
  space_id: number;
  user_id: string;
  date_ymd: string;
  hours: number[];
  notes?: string;
}

export interface UpdateSlotRequest {
  status?: 'available' | 'reserved' | 'blocked';
  payment_status?: PaymentStatus;
  price?: number;
  space_id: number;
  notes?: string;
}

export type TimeSlotStatus = "available" | "reserved" | "cancelled" | "blocked" | "paid";

export type Reservation = {
  id: number;
  space: string;
  date: string; // ISO yyyy-mm-dd
  hours: number[];
  status: ReservationStatus;
  paymentStatus?: PaymentStatus;
  contactName: string;
  contactEmail: string;
  notes?: string;
  totalPrice?: number;
};

export type SlotInfo = {
  hour: number;
  status: TimeSlotStatus;
  paymentStatus?: PaymentStatus;
  price: number;
  slotId?: number;
  reservation?: Reservation;
};

export type ReservationFormState = {
  space: string;
  contactName: string;
  contactEmail: string;
  notes: string;
  status: ReservationStatus;
  paymentStatus?: PaymentStatus;
  price?: number;
};
