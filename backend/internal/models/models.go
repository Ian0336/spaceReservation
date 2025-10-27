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

// Space represents a reservable space
type Space struct {
	ID        int64     `gorm:"primaryKey;autoIncrement" json:"id"`
	Name      string    `gorm:"unique;not null" json:"name"`
	Timezone  string    `gorm:"not null;default:Asia/Taipei" json:"timezone"`
	IsActive  bool      `gorm:"not null;default:true" json:"is_active"`
	Address   *string   `json:"address,omitempty"`
	Capacity  *int      `json:"capacity,omitempty"`
	Meta      string    `gorm:"type:jsonb;default:'{}'" json:"meta,omitempty"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// TableName specifies the table name for Space
func (Space) TableName() string {
	return "spaces"
}

// User represents a system user
type User struct {
	ID         string    `gorm:"primaryKey;size:64" json:"id"`
	Name       string    `gorm:"not null" json:"name"`
	Email      string    `gorm:"unique;not null" json:"email"`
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

// TimeSlot represents a single hour slot for a space
type TimeSlot struct {
	ID             int64      `gorm:"primaryKey;autoIncrement" json:"id"`
	SpaceID        int64      `gorm:"not null;index:idx_slots_space_day,priority:1;index:idx_slots_status_day,priority:2;uniqueIndex:ux_slot,priority:1" json:"space_id"`
	UserID         *string    `gorm:"type:varchar(64);index" json:"user_id,omitempty"`
	DateYMD        string     `gorm:"type:date;not null;index:idx_slots_space_day,priority:2;index:idx_slots_status_day,priority:3;uniqueIndex:ux_slot,priority:2" json:"date_ymd"`
	Hour0_23       int        `gorm:"column:hour_0_23;type:smallint;not null;check:hour_0_23 >= 0 AND hour_0_23 <= 23;uniqueIndex:ux_slot,priority:3" json:"hour_0_23"`
	Timezone       string     `gorm:"not null;default:Asia/Taipei" json:"timezone"`
	Status         SlotStatus `gorm:"type:slot_status;not null;default:available;index:idx_slots_status_day,priority:1" json:"status"`
	ReservationRef *string    `gorm:"index" json:"reservation_ref,omitempty"`
	Notes          *string    `json:"notes,omitempty"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`

	// Relations
	Space *Space `gorm:"foreignKey:SpaceID;constraint:OnDelete:CASCADE" json:"-"`
	User  *User  `gorm:"foreignKey:UserID;constraint:OnDelete:SET NULL" json:"-"`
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

// ReservationSummary groups slots by reservation reference
type ReservationSummary struct {
	ReservationRef string    `json:"reservation_ref"`
	SpaceID        int64     `json:"space_id"`
	SpaceName      string    `json:"space_name"`
	UserID         string    `json:"user_id"`
	UserName       string    `json:"user_name"`
	UserEmail      string    `json:"user_email"`
	UserPhone      string    `json:"user_phone,omitempty"`
	DateYMD        string    `json:"date_ymd"`
	Hours          []int     `json:"hours"`
	Notes          string    `json:"notes,omitempty"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

// DTOs for API requests

// CreateSpaceRequest for creating a new space
type CreateSpaceRequest struct {
	Name     string `json:"name"`
	Timezone string `json:"timezone"`
	Address  string `json:"address,omitempty"`
	Capacity int    `json:"capacity,omitempty"`
	Meta     string `json:"meta,omitempty"`
}

// UpdateSpaceRequest for updating space details
type UpdateSpaceRequest struct {
	Name     *string `json:"name,omitempty"`
	Timezone *string `json:"timezone,omitempty"`
	IsActive *bool   `json:"is_active,omitempty"`
	Address  *string `json:"address,omitempty"`
	Capacity *int    `json:"capacity,omitempty"`
	Meta     *string `json:"meta,omitempty"`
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
	SpaceID      int64  `json:"space_id"`
	DateYMD      string `json:"date_ymd"`
	Timezone     string `json:"timezone,omitempty"`
	BlockedHours []int  `json:"blocked_hours,omitempty"`
}

// UpdateSlotRequest for updating a single slot
type UpdateSlotRequest struct {
	Status         *string `json:"status,omitempty"`
	UserID         *string `json:"user_id,omitempty"`
	ReservationRef *string `json:"reservation_ref,omitempty"`
	Notes          *string `json:"notes,omitempty"`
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
type UpdateReservationRequest struct {
	Notes *string `json:"notes,omitempty"`
}

// ReleaseSlotRequest for releasing specific hours from a reservation
type ReleaseSlotRequest struct {
	ReservationRef string `json:"reservation_ref"`
	Hours          []int  `json:"hours"`
}

// BatchUpdateSlotsRequest for updating multiple slots at once
type BatchUpdateSlotsRequest struct {
	SlotIDs        []int64 `json:"slot_ids"`
	Status         *string `json:"status,omitempty"`
	UserID         *string `json:"user_id,omitempty"`
	ReservationRef *string `json:"reservation_ref,omitempty"`
	Notes          *string `json:"notes,omitempty"`
}

// LoginRequest for login
type LoginRequest struct {
	Token string `json:"token"`
}
