package models

import (
	"time"
)

// SlotStatus represents the status of a time slot
type SlotStatus string

const (
	SlotStatusAvailable SlotStatus = "available"
	SlotStatusReserved  SlotStatus = "reserved"
	SlotStatusBlocked   SlotStatus = "blocked"
)

// PaymentStatus represents the payment status of a reservation
type PaymentStatus string

const (
	PaymentStatusPending   PaymentStatus = "pending"
	PaymentStatusCompleted PaymentStatus = "completed"
	PaymentStatusFailed    PaymentStatus = "failed"
	PaymentStatusRefunded  PaymentStatus = "refunded"
	PaymentStatusNA        PaymentStatus = "n/a" // Not applicable (e.g., for blocked slots)
)

// ReservationNoticeStatus represents the status of reservation notices
type ReservationNoticeStatus string

const (
	ReservationNoticeStatusUnsent     ReservationNoticeStatus = "unsent"
	ReservationNoticeStatusProcessing ReservationNoticeStatus = "processing"
	ReservationNoticeStatusSent       ReservationNoticeStatus = "sent"
)

// Space represents a reservable space
type Space struct {
	ID          int64     `gorm:"primaryKey;autoIncrement" json:"id"`
	Name        string    `gorm:"unique;not null" json:"name"`
	Timezone    string    `gorm:"not null;default:Asia/Taipei" json:"timezone"`
	IsActive    bool      `gorm:"not null;default:true" json:"is_active"`
	Address     *string   `json:"address,omitempty"`
	Capacity    *int      `json:"capacity,omitempty"`
	Size        *string   `json:"size,omitempty"`
	Description *string   `json:"description,omitempty"`
	Equipment   *string   `json:"equipment,omitempty"`
	PaymentInfo *string   `gorm:"type:text" json:"payment_info,omitempty"`
	Meta        string    `gorm:"type:jsonb;default:'{}'" json:"meta,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// TableName specifies the table name for Space
func (Space) TableName() string {
	return "spaces"
}

// User represents a system user
type User struct {
	ID         string    `gorm:"primaryKey;size:64" json:"id"`
	Name       string    `gorm:"not null" json:"name"`
	Email      *string   `json:"email,omitempty"`
	Phone      *string   `json:"phone,omitempty"`
	PictureURL *string   `json:"picture_url,omitempty"`
	Meta       string    `gorm:"type:jsonb;default:'{}'" json:"meta,omitempty"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

// TableName specifies the table name for User
func (User) TableName() string {
	return "users"
}

// SpaceAdmin represents the admin relationship between users and spaces
type SpaceAdmin struct {
	ID        int64     `gorm:"primaryKey;autoIncrement" json:"id"`
	SpaceID   int64     `gorm:"not null;uniqueIndex:ux_space_admin,priority:1;index" json:"space_id"`
	UserID    string    `gorm:"type:varchar(64);not null;uniqueIndex:ux_space_admin,priority:2;index" json:"user_id"`
	Enabled   bool      `gorm:"not null;default:true" json:"enabled"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	// Relations
	Space *Space `gorm:"foreignKey:SpaceID;constraint:OnDelete:CASCADE" json:"-"`
	User  *User  `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"-"`
}

// TableName specifies the table name for SpaceAdmin
func (SpaceAdmin) TableName() string {
	return "space_admins"
}

// Reservation stores only reservation/order data, not slot ids
type Reservation struct {
	ID            int64                   `gorm:"primaryKey;autoIncrement" json:"id"`
	SpaceID       int64                   `gorm:"not null;index" json:"space_id"`
	UserID        string                  `gorm:"type:varchar(64);not null;index" json:"user_id"`
	NoticeStatus  ReservationNoticeStatus `gorm:"type:reservation_notice_status;not null;default:unsent;index" json:"notice_status"`
	PaymentStatus PaymentStatus           `gorm:"type:payment_status;not null;default:pending;index" json:"payment_status"`
	TotalPrice    float64                 `gorm:"type:numeric(10,2);not null;default:0" json:"total_price"`
	Notes         *string                 `json:"notes,omitempty"`
	CreatedAt     time.Time               `json:"created_at"`
	UpdatedAt     time.Time               `json:"updated_at"`

	// Relations
	Space     *Space     `gorm:"foreignKey:SpaceID;constraint:OnDelete:CASCADE" json:"-"`
	User      *User      `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"-"`
	TimeSlots []TimeSlot `gorm:"foreignKey:ReservationID" json:"-"`
}

// TableName specifies the table name for Reservation
func (Reservation) TableName() string {
	return "reservations"
}

// TimeSlot represents a single hour slot for a space
type TimeSlot struct {
	ID            int64      `gorm:"primaryKey;autoIncrement" json:"id"`
	SpaceID       int64      `gorm:"not null;index:idx_slots_space_day,priority:1;index:idx_slots_status_day,priority:2;uniqueIndex:ux_slot,priority:1" json:"space_id"`
	DateYMD       string     `gorm:"type:date;not null;index:idx_slots_space_day,priority:2;index:idx_slots_status_day,priority:3;uniqueIndex:ux_slot,priority:2" json:"date_ymd"`
	Hour0_23      int        `gorm:"column:hour_0_23;type:smallint;not null;check:hour_0_23 >= 0 AND hour_0_23 <= 23;uniqueIndex:ux_slot,priority:3" json:"hour_0_23"`
	Timezone      string     `gorm:"not null;default:Asia/Taipei" json:"timezone"`
	Status        SlotStatus `gorm:"type:slot_status;not null;default:available;index:idx_slots_status_day,priority:1" json:"status"`
	Price         float64    `gorm:"type:numeric(10,2);not null;default:0" json:"price"`
	Notes         *string    `json:"notes,omitempty"`
	ReservationID *int64     `gorm:"index;check:status != 'reserved' OR reservation_id IS NOT NULL" json:"reservation_id,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at"`

	// Relations
	Space       *Space       `gorm:"foreignKey:SpaceID;constraint:OnDelete:CASCADE" json:"-"`
	Reservation *Reservation `gorm:"foreignKey:ReservationID;constraint:OnDelete:SET NULL" json:"-"`
}

// TableName specifies the table name for TimeSlot
func (TimeSlot) TableName() string {
	return "time_slots"
}

// Extended models for API responses

// TimeSlotWithDetails includes user and space information
type TimeSlotWithDetails struct {
	TimeSlot
	SpaceName *string `json:"space_name,omitempty"`
	UserName  *string `json:"user_name,omitempty"`
	UserEmail *string `json:"user_email,omitempty"`
	UserPhone *string `json:"user_phone,omitempty"`
}

// ReservationSummary includes reservation info with slot details
type ReservationSummary struct {
	ID            int64     `json:"id"`
	SpaceID       int64     `json:"space_id"`
	SpaceName     string    `json:"space_name"`
	UserID        string    `json:"user_id"`
	UserName      string    `json:"user_name"`
	UserEmail     string    `json:"user_email"`
	UserPhone     string    `json:"user_phone,omitempty"`
	NoticeStatus  string    `json:"notice_status"`
	PaymentStatus string    `json:"payment_status"`
	Notes         string    `json:"notes,omitempty"`
	DateYMD       string    `json:"date_ymd"` // Date of the first slot
	Hours         []int     `json:"hours"`
	TotalPrice    float64   `json:"total_price"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

// DTOs for API requests

// CreateSpaceRequest for creating a new space
type CreateSpaceRequest struct {
	Name        string `json:"name"`
	Timezone    string `json:"timezone"`
	Address     string `json:"address,omitempty"`
	Capacity    int    `json:"capacity,omitempty"`
	Size        string `json:"size,omitempty"`
	Description string `json:"description,omitempty"`
	Equipment   string `json:"equipment,omitempty"`
	PaymentInfo string `json:"payment_info,omitempty"`
	Meta        string `json:"meta,omitempty"`
}

// UpdateSpaceRequest for updating space details
type UpdateSpaceRequest struct {
	Name        *string `json:"name,omitempty"`
	Timezone    *string `json:"timezone,omitempty"`
	IsActive    *bool   `json:"is_active,omitempty"`
	Address     *string `json:"address,omitempty"`
	Capacity    *int    `json:"capacity,omitempty"`
	Size        *string `json:"size,omitempty"`
	Description *string `json:"description,omitempty"`
	Equipment   *string `json:"equipment,omitempty"`
	PaymentInfo *string `json:"payment_info,omitempty"`
	Meta        *string `json:"meta,omitempty"`
}

// CreateUserRequest for creating a new user
type CreateUserRequest struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
	Phone string `json:"phone,omitempty"`
	Meta  string `json:"meta,omitempty"`
}

// UpdateUserRequest for updating user details
type UpdateUserRequest struct {
	Name  *string `json:"name,omitempty"`
	Email *string `json:"email,omitempty"`
	Phone *string `json:"phone,omitempty"`
	Meta  *string `json:"meta,omitempty"`
}

// CreateSlotsRequest for batch creating slots for a date
type CreateSlotsRequest struct {
	SpaceID      int64     `json:"space_id"`
	DateYMD      string    `json:"date_ymd"`
	Timezone     string    `json:"timezone,omitempty"`
	BlockedHours []int     `json:"blocked_hours,omitempty"`
	Prices       []float64 `json:"prices"` // Array of 24 prices, one for each hour (0-23), required
}

// UpdateSlotRequest for updating a single slot
type UpdateSlotRequest struct {
	Status        *string  `json:"status,omitempty"`
	SpaceID       int64    `json:"space_id,omitempty"`
	PaymentStatus *string  `json:"payment_status,omitempty"`
	Price         *float64 `json:"price,omitempty"`
	Notes         *string  `json:"notes,omitempty"`
}

// CreateReservationRequest for creating a new reservation
type CreateReservationRequest struct {
	SpaceID int64  `json:"space_id"`
	UserID  string `json:"user_id"`
	DateYMD string `json:"date_ymd"`
	Hours   []int  `json:"hours"`
	Notes   string `json:"notes,omitempty"`
}

// UpdateReservationRequest for updating reservation details
// Note: Admin cannot update reservation slots, only can delete reservation to change slots
type UpdateReservationRequest struct {
	SpaceID       int64   `json:"space_id"`
	Notes         *string `json:"notes,omitempty"`
	PaymentStatus *string `json:"payment_status,omitempty"`
	Status        *string `json:"status,omitempty"`
}

// DeleteReservationRequest for deleting a reservation
type DeleteReservationRequest struct {
	SpaceID int64 `json:"space_id"`
}

// BatchUpdateSlotsRequest for updating multiple slots at once
type BatchUpdateSlotsRequest struct {
	SlotIDs       []int64    `json:"slot_ids"`
	SpaceID       int64      `json:"space_id,omitempty"`
	Status        *string    `json:"status,omitempty"`
	PaymentStatus *string    `json:"payment_status,omitempty"`
	Price         *float64   `json:"price,omitempty"`  // Single price for all slots
	Prices        []*float64 `json:"prices,omitempty"` // Individual prices per slot (array must match SlotIDs length)
	Notes         *string    `json:"notes,omitempty"`
}

// LoginRequest for login
type LoginRequest struct {
	Token string `json:"token"`
}

// CreateSpaceAdminRequest for adding an admin to a space
type CreateSpaceAdminRequest struct {
	SpaceID int64  `json:"space_id"`
	UserID  string `json:"user_id"`
}

// SpaceAdminWithDetails includes user and space information
type SpaceAdminWithDetails struct {
	SpaceAdmin
	SpaceName *string `json:"space_name,omitempty"`
	UserName  *string `json:"user_name,omitempty"`
	UserEmail *string `json:"user_email,omitempty"`
}

// NotificationPayload represents the payload from PostgreSQL NOTIFY
type NotificationPayload struct {
	ReservationID int64 `json:"reservation_id"`
}
