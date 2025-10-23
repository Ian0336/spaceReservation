// API Client for Space Reservation Backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

// Types matching backend models
export interface Space {
  id: number;
  name: string;
  timezone: string;
  is_active: boolean;
  address?: string;
  capacity?: number;
  meta?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  meta?: string;
  created_at: string;
  updated_at: string;
}

export interface TimeSlot {
  id: number;
  space_id: number;
  user_id?: number;
  date_ymd: string;
  hour_0_23: number;
  timezone: string;
  status: 'available' | 'reserved' | 'blocked';
  reservation_ref?: string;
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
  reservation_ref: string;
  space_id: number;
  space_name: string;
  user_id: number;
  user_name: string;
  user_email: string;
  user_phone?: string;
  date_ymd: string;
  hours: number[];
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSlotsRequest {
  space_id: number;
  date_ymd: string;
  timezone?: string;
  blocked_hours?: number[];
}

export interface CreateReservationRequest {
  space_id: number;
  user_id: number;
  date_ymd: string;
  hours: number[];
  notes?: string;
}

export interface UpdateSlotRequest {
  status?: 'available' | 'reserved' | 'blocked';
  user_id?: number;
  reservation_ref?: string;
  notes?: string;
}

// API Error handling
class APIError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new APIError(
        response.status,
        errorData.error || 'Request failed',
        errorData.message
      );
    }

    return await response.json();
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }
    throw new APIError(0, 'Network error', error instanceof Error ? error.message : 'Unknown error');
  }
}

// Spaces API
export const spacesAPI = {
  list: (activeOnly = false) =>
    fetchAPI<Space[]>(`/spaces${activeOnly ? '?active_only=true' : ''}`),
  
  get: (id: number) =>
    fetchAPI<Space>(`/spaces/${id}`),
  
  create: (data: { name: string; timezone?: string; address?: string; capacity?: number }) =>
    fetchAPI<Space>('/spaces', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (id: number, data: Partial<Space>) =>
    fetchAPI<Space>(`/spaces/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (id: number) =>
    fetchAPI<{ message: string }>(`/spaces/${id}`, {
      method: 'DELETE',
    }),
};

// Users API
export const usersAPI = {
  list: (params?: { email?: string; phone?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return fetchAPI<User[]>(`/users${query ? `?${query}` : ''}`);
  },
  
  get: (id: number) =>
    fetchAPI<User>(`/users/${id}`),
  
  create: (data: { name: string; email: string; phone?: string }) =>
    fetchAPI<User>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (id: number, data: Partial<User>) =>
    fetchAPI<User>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (id: number) =>
    fetchAPI<{ message: string }>(`/users/${id}`, {
      method: 'DELETE',
    }),
};

// Slots API
export const slotsAPI = {
  list: (params?: {
    space_id?: number;
    date_ymd?: string;
    status?: string;
    user_id?: number;
    with_details?: boolean;
  }) => {
    const query = new URLSearchParams();
    if (params?.space_id) query.set('space_id', params.space_id.toString());
    if (params?.date_ymd) query.set('date_ymd', params.date_ymd);
    if (params?.status) query.set('status', params.status);
    if (params?.user_id) query.set('user_id', params.user_id.toString());
    if (params?.with_details) query.set('with_details', 'true');
    
    return fetchAPI<TimeSlot[] | TimeSlotWithDetails[]>(
      `/slots${query.toString() ? `?${query.toString()}` : ''}`
    );
  },
  
  get: (id: number) =>
    fetchAPI<TimeSlot>(`/slots/${id}`),
  
  createBatch: (data: CreateSlotsRequest) =>
    fetchAPI<{ message: string; created_count: number; space_id: number; date_ymd: string }>(
      '/slots/batch',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),
  
  update: (id: number, data: UpdateSlotRequest) =>
    fetchAPI<TimeSlot>(`/slots/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  batchUpdate: (data: { slot_ids: number[] } & UpdateSlotRequest) =>
    fetchAPI<{ message: string; rows_affected: number; requested_ids: number }>(
      '/slots/batch',
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    ),
  
  delete: (id: number) =>
    fetchAPI<{ message: string }>(`/slots/${id}`, {
      method: 'DELETE',
    }),
};

// Reservations API
export const reservationsAPI = {
  list: (params?: { space_id?: number; user_id?: number; date_ymd?: string }) => {
    const query = new URLSearchParams();
    if (params?.space_id) query.set('space_id', params.space_id.toString());
    if (params?.user_id) query.set('user_id', params.user_id.toString());
    if (params?.date_ymd) query.set('date_ymd', params.date_ymd);
    
    return fetchAPI<ReservationSummary[]>(
      `/reservations${query.toString() ? `?${query.toString()}` : ''}`
    );
  },
  
  get: (ref: string) =>
    fetchAPI<ReservationSummary>(`/reservations/${ref}`),
  
  create: (data: CreateReservationRequest) =>
    fetchAPI<ReservationSummary>('/reservations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (ref: string, data: { notes?: string }) =>
    fetchAPI<ReservationSummary>(`/reservations/${ref}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (ref: string) =>
    fetchAPI<{ message: string; slots_released: number }>(`/reservations/${ref}`, {
      method: 'DELETE',
    }),
  
  releaseSlots: (data: { reservation_ref: string; hours: number[] }) =>
    fetchAPI<{ message: string; slots_released: number }>('/reservations/release', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Health check
export const healthCheck = () =>
  fetchAPI<{ status: string }>('/health'.replace('/api', ''));

export { APIError };

