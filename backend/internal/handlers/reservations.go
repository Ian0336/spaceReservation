package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"spaceReservation/internal/models"
	"spaceReservation/internal/utils"
	"strconv"
	"time"

	"github.com/google/uuid"
	"github.com/gorilla/mux"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// ReservationsHandler handles all reservation-related endpoints
type ReservationsHandler struct {
	DB *gorm.DB
}

// NewReservationsHandler creates a new reservations handler
func NewReservationsHandler(db *gorm.DB) *ReservationsHandler {
	return &ReservationsHandler{DB: db}
}

// ListReservations handles GET /api/reservations
// Returns grouped reservations by reservation_ref
func (h *ReservationsHandler) ListReservations(w http.ResponseWriter, r *http.Request) {
	spaceID := r.URL.Query().Get("space_id")
	userID := r.URL.Query().Get("user_id")
	dateYMD := r.URL.Query().Get("date_ymd")

	type ReservationRow struct {
		ReservationRef string
		SpaceID        int64
		SpaceName      string
		UserID         string
		UserName       string
		UserEmail      string
		UserPhone      *string
		DateYMD        string
		Hours          string // JSON array string
		Notes          *string
		TotalPrice     float64
		PaymentStatus  string
		CreatedAt      time.Time
		UpdatedAt      time.Time
	}

	thisUserID := r.Context().Value("userID").(string)
	if userID != thisUserID {
		spaceIDInt, err := strconv.ParseInt(spaceID, 10, 64)
		if err != nil {
			utils.RespondError(w, http.StatusBadRequest, "Invalid space ID", err)
			return
		}
		if !utils.IsSpaceAdmin(h.DB, thisUserID, spaceIDInt) {
			utils.RespondError(w, http.StatusForbidden, "User is not an admin of the space", nil)
			return
		}
	}

	var rows []ReservationRow
	query := h.DB.Table("time_slots ts").
		Select(`
			ts.reservation_ref,
			ts.space_id,
			s.name as space_name,
			ts.user_id,
			u.name as user_name,
			u.email as user_email,
			u.phone as user_phone,
			ts.date_ymd,
			json_agg(ts.hour_0_23 ORDER BY ts.hour_0_23) as hours,
			MAX(ts.notes) as notes,
			SUM(ts.price) as total_price,
			MAX(ts.payment_status) as payment_status,
			MIN(ts.created_at) as created_at,
			MAX(ts.updated_at) as updated_at
		`).
		Joins("JOIN spaces s ON ts.space_id = s.id").
		Joins("JOIN users u ON ts.user_id = u.id").
		Where("ts.status = ? AND ts.reservation_ref IS NOT NULL", "reserved")

	if spaceID != "" {
		query = query.Where("ts.space_id = ?", spaceID)
	}
	if userID != "" {
		query = query.Where("ts.user_id = ?", userID)
	}
	if dateYMD != "" {
		query = query.Where("ts.date_ymd = ?", dateYMD)
	}

	query = query.Group("ts.reservation_ref, ts.space_id, s.name, ts.user_id, u.name, u.email, u.phone, ts.date_ymd").
		Order("ts.date_ymd DESC, MIN(ts.hour_0_23)")

	if err := query.Scan(&rows).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to query reservations", err)
		return
	}

	// Convert to ReservationSummary
	var reservations []models.ReservationSummary
	for _, row := range rows {
		var hours []int
		if err := json.Unmarshal([]byte(row.Hours), &hours); err != nil {
			utils.RespondError(w, http.StatusInternalServerError, "Failed to parse hours", err)
			return
		}

		summary := models.ReservationSummary{
			ReservationRef: row.ReservationRef,
			SpaceID:        row.SpaceID,
			SpaceName:      row.SpaceName,
			UserID:         row.UserID,
			UserName:       row.UserName,
			UserEmail:      row.UserEmail,
			DateYMD:        row.DateYMD,
			Hours:          hours,
			TotalPrice:     row.TotalPrice,
			PaymentStatus:  row.PaymentStatus,
			CreatedAt:      row.CreatedAt,
			UpdatedAt:      row.UpdatedAt,
		}

		if row.UserPhone != nil {
			summary.UserPhone = *row.UserPhone
		}
		if row.Notes != nil {
			summary.Notes = *row.Notes
		}

		reservations = append(reservations, summary)
	}

	if reservations == nil {
		reservations = []models.ReservationSummary{}
	}

	utils.RespondJSON(w, http.StatusOK, reservations)
}

// GetReservation handles GET /api/reservations/{ref}
func (h *ReservationsHandler) GetReservation(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	ref := vars["ref"]

	if ref == "" {
		utils.RespondError(w, http.StatusBadRequest, "Reservation reference is required", nil)
		return
	}

	type ReservationRow struct {
		ReservationRef string
		SpaceID        int64
		SpaceName      string
		UserID         string
		UserName       string
		UserEmail      string
		UserPhone      *string
		DateYMD        string
		Hours          string // JSON array string
		Notes          *string
		TotalPrice     float64
		PaymentStatus  string
		CreatedAt      time.Time
		UpdatedAt      time.Time
	}

	var row ReservationRow
	err := h.DB.Table("time_slots ts").
		Select(`
			ts.reservation_ref,
			ts.space_id,
			s.name as space_name,
			ts.user_id,
			u.name as user_name,
			u.email as user_email,
			u.phone as user_phone,
			ts.date_ymd,
			json_agg(ts.hour_0_23 ORDER BY ts.hour_0_23) as hours,
			MAX(ts.notes) as notes,
			SUM(ts.price) as total_price,
			MAX(ts.payment_status) as payment_status,
			MIN(ts.created_at) as created_at,
			MAX(ts.updated_at) as updated_at
		`).
		Joins("JOIN spaces s ON ts.space_id = s.id").
		Joins("JOIN users u ON ts.user_id = u.id").
		Where("ts.reservation_ref = ?", ref).
		Group("ts.reservation_ref, ts.space_id, s.name, ts.user_id, u.name, u.email, u.phone, ts.date_ymd").
		Scan(&row).Error

	if err != nil {
		if err == gorm.ErrRecordNotFound {
			utils.RespondError(w, http.StatusNotFound, "Reservation not found", nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to query reservation", err)
		return
	}

	var hours []int
	if err := json.Unmarshal([]byte(row.Hours), &hours); err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to parse hours", err)
		return
	}

	summary := models.ReservationSummary{
		ReservationRef: row.ReservationRef,
		SpaceID:        row.SpaceID,
		SpaceName:      row.SpaceName,
		UserID:         row.UserID,
		UserName:       row.UserName,
		UserEmail:      row.UserEmail,
		DateYMD:        row.DateYMD,
		Hours:          hours,
		TotalPrice:     row.TotalPrice,
		PaymentStatus:  row.PaymentStatus,
		CreatedAt:      row.CreatedAt,
		UpdatedAt:      row.UpdatedAt,
	}

	if row.UserPhone != nil {
		summary.UserPhone = *row.UserPhone
	}
	if row.Notes != nil {
		summary.Notes = *row.Notes
	}

	utils.RespondJSON(w, http.StatusOK, summary)
}

// CreateReservation handles POST /api/reservations
func (h *ReservationsHandler) CreateReservation(w http.ResponseWriter, r *http.Request) {
	var req models.CreateReservationRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Validate required fields
	if req.SpaceID == 0 {
		utils.RespondError(w, http.StatusBadRequest, "space_id is required", nil)
		return
	}
	if req.UserID == "" {
		utils.RespondError(w, http.StatusBadRequest, "user_id is required", nil)
		return
	}
	if req.DateYMD == "" {
		utils.RespondError(w, http.StatusBadRequest, "date_ymd is required", nil)
		return
	}
	if len(req.Hours) == 0 {
		utils.RespondError(w, http.StatusBadRequest, "hours is required and must not be empty", nil)
		return
	}

	// Check if user has email and phone
	user := models.User{}
	if err := h.DB.First(&user, "id = ?", req.UserID).Error; err != nil {
		utils.RespondError(w, http.StatusNotFound, "User not found", nil)
		return
	}
	if user.Email == nil || user.Phone == nil {
		utils.RespondError(w, http.StatusBadRequest, "User email and phone are required", nil)
		return
	}

	thisUserID := r.Context().Value("userID").(string)
	if req.UserID != thisUserID {
		utils.RespondError(w, http.StatusForbidden, "You are not allowed to create reservation for this user", nil)
		return
	}

	// Validate hours are in range
	for _, hour := range req.Hours {
		if hour < 0 || hour > 23 {
			utils.RespondError(w, http.StatusBadRequest, "hours must be between 0 and 23", nil)
			return
		}
	}

	// Begin transaction
	var reservationRef string
	err := h.DB.Transaction(func(tx *gorm.DB) error {
		// Check if requested slots exist and are available
		var slots []models.TimeSlot
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("space_id = ? AND date_ymd = ? AND hour_0_23 IN ?", req.SpaceID, req.DateYMD, req.Hours).
			Find(&slots).Error; err != nil {
			return err
		}

		if len(slots) != len(req.Hours) {
			return fmt.Errorf("some requested slots do not exist")
		}

		// Check if all slots are available
		slotIDs := []int64{}
		for _, slot := range slots {
			if slot.Status != models.SlotStatusAvailable {
				return fmt.Errorf("slot %d is not available (status: %s)", slot.ID, slot.Status)
			}
			slotIDs = append(slotIDs, slot.ID)
		}

		// Generate unique reservation reference
		reservationRef = fmt.Sprintf("res-%s", uuid.New().String())

		// Update slots to reserved status
		updates := map[string]interface{}{
			"status":          models.SlotStatusReserved,
			"payment_status":  models.PaymentStatusPending,
			"user_id":         req.UserID,
			"reservation_ref": reservationRef,
		}
		if req.Notes != "" {
			updates["notes"] = req.Notes
		}

		if err := tx.Model(&models.TimeSlot{}).Where("id IN ?", slotIDs).Updates(updates).Error; err != nil {
			return err
		}

		return nil
	})

	if err != nil {
		if err.Error() == "some requested slots do not exist" {
			utils.RespondError(w, http.StatusBadRequest, err.Error(), nil)
			return
		}
		if len(err.Error()) > 0 && err.Error()[:4] == "slot" {
			utils.RespondError(w, http.StatusConflict, err.Error(), nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to create reservation", err)
		return
	}

	// Fetch and return the created reservation
	type ReservationRow struct {
		ReservationRef string
		SpaceID        int64
		SpaceName      string
		UserID         string
		UserName       string
		UserEmail      string
		UserPhone      *string
		DateYMD        string
		Hours          string
		Notes          *string
		TotalPrice     float64
		PaymentStatus  string
		CreatedAt      time.Time
		UpdatedAt      time.Time
	}

	var row ReservationRow
	err = h.DB.Table("time_slots ts").
		Select(`
			ts.reservation_ref,
			ts.space_id,
			s.name as space_name,
			ts.user_id,
			u.name as user_name,
			u.email as user_email,
			u.phone as user_phone,
			ts.date_ymd,
			json_agg(ts.hour_0_23 ORDER BY ts.hour_0_23) as hours,
			MAX(ts.notes) as notes,
			SUM(ts.price) as total_price,
			MAX(ts.payment_status) as payment_status,
			MIN(ts.created_at) as created_at,
			MAX(ts.updated_at) as updated_at
		`).
		Joins("JOIN spaces s ON ts.space_id = s.id").
		Joins("JOIN users u ON ts.user_id = u.id").
		Where("ts.reservation_ref = ?", reservationRef).
		Group("ts.reservation_ref, ts.space_id, s.name, ts.user_id, u.name, u.email, u.phone, ts.date_ymd").
		Scan(&row).Error

	if err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to fetch created reservation", err)
		return
	}

	var hours []int
	if err := json.Unmarshal([]byte(row.Hours), &hours); err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to parse hours", err)
		return
	}

	summary := models.ReservationSummary{
		ReservationRef: row.ReservationRef,
		SpaceID:        row.SpaceID,
		SpaceName:      row.SpaceName,
		UserID:         row.UserID,
		UserName:       row.UserName,
		UserEmail:      row.UserEmail,
		DateYMD:        row.DateYMD,
		Hours:          hours,
		TotalPrice:     row.TotalPrice,
		PaymentStatus:  row.PaymentStatus,
		CreatedAt:      row.CreatedAt,
		UpdatedAt:      row.UpdatedAt,
	}

	if row.UserPhone != nil {
		summary.UserPhone = *row.UserPhone
	}
	if row.Notes != nil {
		summary.Notes = *row.Notes
	}

	utils.RespondJSON(w, http.StatusCreated, summary)
}

// UpdateReservation handles PUT /api/reservations/{ref}
func (h *ReservationsHandler) UpdateReservation(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	ref := vars["ref"]

	if ref == "" {
		utils.RespondError(w, http.StatusBadRequest, "Reservation reference is required", nil)
		return
	}

	var req models.UpdateReservationRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// if user is not an admin of the space, return error
	userID := r.Context().Value("userID").(string)
	if !utils.RequireSpaceAdmin(w, h.DB, userID, req.SpaceID) {
		// utils.RespondError(w, http.StatusForbidden, "User is not an admin of the space", nil)
		return
	}

	// Only notes can be updated for now
	if req.Notes == nil {
		utils.RespondError(w, http.StatusBadRequest, "No fields to update", nil)
		return
	}

	var notes interface{}
	if *req.Notes == "" {
		notes = nil
	} else {
		notes = *req.Notes
	}
	var paymentStatus interface{}
	if *req.PaymentStatus == "" {
		paymentStatus = nil
	} else {
		paymentStatus = *req.PaymentStatus
	}

	result := h.DB.Model(&models.TimeSlot{}).
		Where("reservation_ref = ?", ref).
		Update("notes", notes).
		Update("payment_status", paymentStatus)

	if result.Error != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to update reservation", result.Error)
		return
	}

	if result.RowsAffected == 0 {
		utils.RespondError(w, http.StatusNotFound, "Reservation not found", nil)
		return
	}

	// Fetch and return updated reservation
	type ReservationRow struct {
		ReservationRef string
		SpaceID        int64
		SpaceName      string
		UserID         string
		UserName       string
		UserEmail      string
		UserPhone      *string
		DateYMD        string
		Hours          string
		Notes          *string
		TotalPrice     float64
		PaymentStatus  string
		CreatedAt      time.Time
		UpdatedAt      time.Time
	}

	var row ReservationRow
	err := h.DB.Table("time_slots ts").
		Select(`
			ts.reservation_ref,
			ts.space_id,
			s.name as space_name,
			ts.user_id,
			u.name as user_name,
			u.email as user_email,
			u.phone as user_phone,
			ts.date_ymd,
			json_agg(ts.hour_0_23 ORDER BY ts.hour_0_23) as hours,
			MAX(ts.notes) as notes,
			SUM(ts.price) as total_price,
			MAX(ts.payment_status) as payment_status,
			MIN(ts.created_at) as created_at,
			MAX(ts.updated_at) as updated_at
		`).
		Joins("JOIN spaces s ON ts.space_id = s.id").
		Joins("JOIN users u ON ts.user_id = u.id").
		Where("ts.reservation_ref = ?", ref).
		Group("ts.reservation_ref, ts.space_id, s.name, ts.user_id, u.name, u.email, u.phone, ts.date_ymd").
		Scan(&row).Error

	if err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to fetch updated reservation", err)
		return
	}

	var hours []int
	if err := json.Unmarshal([]byte(row.Hours), &hours); err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to parse hours", err)
		return
	}

	summary := models.ReservationSummary{
		ReservationRef: row.ReservationRef,
		SpaceID:        row.SpaceID,
		SpaceName:      row.SpaceName,
		UserID:         row.UserID,
		UserName:       row.UserName,
		UserEmail:      row.UserEmail,
		DateYMD:        row.DateYMD,
		Hours:          hours,
		TotalPrice:     row.TotalPrice,
		PaymentStatus:  row.PaymentStatus,
		CreatedAt:      row.CreatedAt,
		UpdatedAt:      row.UpdatedAt,
	}

	if row.UserPhone != nil {
		summary.UserPhone = *row.UserPhone
	}
	if row.Notes != nil {
		summary.Notes = *row.Notes
	}

	utils.RespondJSON(w, http.StatusOK, summary)
}

// DeleteReservation handles DELETE /api/reservations/{ref}
// Releases all slots associated with the reservation
func (h *ReservationsHandler) DeleteReservation(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	ref := vars["ref"]

	if ref == "" {
		utils.RespondError(w, http.StatusBadRequest, "Reservation reference is required", nil)
		return
	}

	var req models.DeleteReservationRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Get reservation's user ID
	var reservationUserID string
	if err := h.DB.Table("time_slots ts").
		Select("ts.user_id").
		Where("ts.reservation_ref = ?", ref).
		Scan(&reservationUserID).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to get reservation user ID", err)
		return
	}

	// if user is not an admin of the space, return error
	userID := r.Context().Value("userID").(string)
	ishost := utils.IsSpaceAdmin(h.DB, userID, req.SpaceID)
	if !ishost && reservationUserID != userID {
		utils.RespondError(w, http.StatusForbidden, "You are not allowed to delete this reservation", nil)
		return
	}

	// Release all slots (set to available, clear user_id, reservation_ref, notes)
	result := h.DB.Model(&models.TimeSlot{}).
		Where("reservation_ref = ?", ref).
		Updates(map[string]interface{}{
			"status":          models.SlotStatusAvailable,
			"user_id":         nil,
			"reservation_ref": nil,
			"notes":           nil,
		})

	if result.Error != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to delete reservation", result.Error)
		return
	}

	if result.RowsAffected == 0 {
		utils.RespondError(w, http.StatusNotFound, "Reservation not found", nil)
		return
	}

	utils.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"message":        "Reservation deleted successfully",
		"slots_released": result.RowsAffected,
	})
}

// ReleaseSlots handles POST /api/reservations/release
// Releases specific hours from a reservation
func (h *ReservationsHandler) ReleaseSlots(w http.ResponseWriter, r *http.Request) {
	var req models.ReleaseSlotRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	if req.ReservationRef == "" {
		utils.RespondError(w, http.StatusBadRequest, "reservation_ref is required", nil)
		return
	}
	if len(req.Hours) == 0 {
		utils.RespondError(w, http.StatusBadRequest, "hours is required and must not be empty", nil)
		return
	}

	// if user is not an admin of the space, return error
	userID := r.Context().Value("userID").(string)
	if !utils.RequireSpaceAdmin(w, h.DB, userID, req.SpaceID) {
		// utils.RespondError(w, http.StatusForbidden, "User is not an admin of the space", nil)
		return
	}

	// Release specified slots
	result := h.DB.Model(&models.TimeSlot{}).
		Where("reservation_ref = ? AND hour_0_23 IN ?", req.ReservationRef, req.Hours).
		Updates(map[string]interface{}{
			"status":          models.SlotStatusAvailable,
			"user_id":         nil,
			"reservation_ref": nil,
			"notes":           nil,
		})

	if result.Error != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to release slots", result.Error)
		return
	}

	if result.RowsAffected == 0 {
		utils.RespondError(w, http.StatusNotFound, "No matching slots found to release", nil)
		return
	}

	utils.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"message":        "Slots released successfully",
		"slots_released": result.RowsAffected,
	})
}
