// API Client for Space Reservation Backend
import { Space, User, TimeSlot, TimeSlotWithDetails, ReservationSummary, CreateSlotsRequest, CreateReservationRequest, UpdateSlotRequest } from './type';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

// Global token storage
let globalAccessToken: string | null = null;

// Set the access token for all API requests
export function setAccessToken(token: string | null) {
  console.log("setAccessToken", token);
  globalAccessToken = token;
}

// Get the current access token
export function getAccessToken(): string | null {
  return globalAccessToken;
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
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Add Authorization header if token is available
  console.log("globalAccessToken", globalAccessToken);
  if (globalAccessToken) {
    headers['Authorization'] = `Bearer ${globalAccessToken}`;
  }

  // Merge with provided headers
  if (options?.headers) {
    Object.assign(headers, options.headers);
  }
  
  try {
    console.log("fetchAPI", url, headers);
    const response = await fetch(url, {
      ...options,
      headers,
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

// Login API
export const loginAPI = {
  login: (token: string) =>
    fetchAPI<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
};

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
  me: () =>
    fetchAPI<User>(`/users/me`),

  list: (params?: { email?: string; phone?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return fetchAPI<User[]>(`/users${query ? `?${query}` : ''}`);
  },
  
  get: (id: string) =>
    fetchAPI<User>(`/users/${id}`),

  isAdmin: (space_id: number) =>
    fetchAPI<{ is_admin: boolean }>(`/users/admin?space_id=${space_id}`),
  
  create: (data: { id: string; name: string; email: string; phone?: string; meta?: string }) =>
    fetchAPI<User>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (id: string, data: Partial<User>) =>
    fetchAPI<User>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (id: string) =>
    fetchAPI<{ message: string }>(`/users/${id}`, {
      method: 'DELETE',
    }),
};

// Slots API
export const slotsAPI = {
  list: (params?: {
    space_id: number;
    date_ymd?: string;
    status?: string;
    user_id?: string;
    with_details?: boolean;
  }) => {
    const query = new URLSearchParams();
    if (params?.space_id) query.set('space_id', params.space_id.toString());
    if (params?.date_ymd) query.set('date_ymd', params.date_ymd);
    if (params?.status) query.set('status', params.status);
    if (params?.user_id) query.set('user_id', params.user_id);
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
};

// Reservations API
export const reservationsAPI = {
  list: (params?: { space_id?: number; user_id?: string; date_ymd?: string }) => {
    const query = new URLSearchParams();
    if (params?.space_id) query.set('space_id', params.space_id.toString());
    if (params?.user_id) query.set('user_id', params.user_id);
    if (params?.date_ymd) query.set('date_ymd', params.date_ymd);
    
    return fetchAPI<ReservationSummary[]>(
      `/reservations${query.toString() ? `?${query.toString()}` : ''}`
    );
  },
  
  // get: (ref: string) =>
  //   fetchAPI<ReservationSummary>(`/reservations/${ref}`),
  
  create: (data: CreateReservationRequest) =>
    fetchAPI<ReservationSummary>('/reservations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (ref: string, data: { space_id: number; notes?: string; payment_status?: string }) =>
    fetchAPI<ReservationSummary>(`/reservations/${ref}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (ref: string, data: { space_id: number }) =>
    fetchAPI<{ message: string; slots_released: number }>(`/reservations/${ref}`, {
      method: 'DELETE',
      body: JSON.stringify(data),
    }),
  
  releaseSlots: (data: { space_id: number; reservation_ref: string; hours: number[] }) =>
    fetchAPI<{ message: string; slots_released: number }>('/reservations/release', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Health check
export const healthCheck = () =>
  fetchAPI<{ status: string }>('/health'.replace('/api', ''));

export type { APIError };
