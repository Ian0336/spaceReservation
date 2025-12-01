package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"spaceReservation/internal/models"
	"spaceReservation/internal/utils"
	"strconv"
	"time"

	"log/slog"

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
// Returns reservations with slot details
func (h *ReservationsHandler) ListReservations(w http.ResponseWriter, r *http.Request) {
	spaceID := r.URL.Query().Get("space_id")
	userID := r.URL.Query().Get("user_id")
	dateYMD := r.URL.Query().Get("date_ymd")

	type ReservationRow struct {
		ID            int64
		SpaceID       int64
		SpaceName     string
		UserID        string
		UserName      string
		UserEmail     string
		UserPhone     *string
		NoticeStatus  string
		PaymentStatus string
		Notes         *string
		DateYMD       string
		Hours         string // JSON array string
		TotalPrice    float64
		CreatedAt     time.Time
		UpdatedAt     time.Time
	}

	thisUserID, ok := GetUserID(r.Context())
	if !ok {
		utils.RespondError(w, http.StatusUnauthorized, "User ID not found in context", nil)
		return
	}
	if userID != "" && userID != thisUserID {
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
	query := h.DB.Table("reservations r").
		Select(`
			r.id,
			r.space_id,
			s.name as space_name,
			r.user_id,
			u.name as user_name,
			u.email as user_email,
			u.phone as user_phone,
			r.notice_status,
			r.payment_status,
			r.total_price,
			r.notes,
			MIN(ts.date_ymd) as date_ymd,
			json_agg(ts.hour_0_23 ORDER BY ts.date_ymd, ts.hour_0_23) as hours,
			r.created_at,
			r.updated_at
		`).
		Joins("JOIN spaces s ON r.space_id = s.id").
		Joins("JOIN users u ON r.user_id = u.id").
		Joins("LEFT JOIN time_slots ts ON ts.reservation_id = r.id").
		Group("r.id, r.space_id, s.name, r.user_id, u.name, u.email, u.phone, r.notice_status, r.payment_status, r.total_price, r.notes, r.created_at, r.updated_at")

	if spaceID != "" {
		spaceIDInt, err := strconv.ParseInt(spaceID, 10, 64)
		if err != nil {
			utils.RespondError(w, http.StatusBadRequest, "Invalid space ID", err)
			return
		}
		query = query.Where("r.space_id = ?", spaceIDInt)
	}
	if userID != "" {
		query = query.Where("r.user_id = ?", userID)
	}
	if dateYMD != "" {
		query = query.Where("ts.date_ymd = ?", dateYMD)
	}

	query = query.Order("r.created_at DESC")

	if err := query.Scan(&rows).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to query reservations", err)
		return
	}

	// Convert to ReservationSummary
	var reservations []models.ReservationSummary
	for _, row := range rows {
		var hours []int
		if row.Hours != "" {
			if err := json.Unmarshal([]byte(row.Hours), &hours); err != nil {
				utils.RespondError(w, http.StatusInternalServerError, "Failed to parse hours", err)
				return
			}
		}

		summary := models.ReservationSummary{
			ID:            row.ID,
			SpaceID:       row.SpaceID,
			SpaceName:     row.SpaceName,
			UserID:        row.UserID,
			UserName:      row.UserName,
			UserEmail:     row.UserEmail,
			NoticeStatus:  row.NoticeStatus,
			PaymentStatus: row.PaymentStatus,
			DateYMD:       row.DateYMD,
			Hours:         hours,
			TotalPrice:    row.TotalPrice,
			CreatedAt:     row.CreatedAt,
			UpdatedAt:     row.UpdatedAt,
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

// GetReservation handles GET /api/reservations/{id}
func (h *ReservationsHandler) GetReservation(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	idStr := vars["id"]

	if idStr == "" {
		utils.RespondError(w, http.StatusBadRequest, "Reservation ID is required", nil)
		return
	}

	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid reservation ID", err)
		return
	}

	type ReservationRow struct {
		ID            int64
		SpaceID       int64
		SpaceName     string
		UserID        string
		UserName      string
		UserEmail     string
		UserPhone     *string
		NoticeStatus  string
		PaymentStatus string
		Notes         *string
		DateYMD       string
		Hours         string // JSON array string
		TotalPrice    float64
		CreatedAt     time.Time
		UpdatedAt     time.Time
	}

	var row ReservationRow
	err = h.DB.Table("reservations r").
		Select(`
			r.id,
			r.space_id,
			s.name as space_name,
			r.user_id,
			u.name as user_name,
			u.email as user_email,
			u.phone as user_phone,
			r.notice_status,
			r.payment_status,
			r.total_price,
			r.notes,
			MIN(ts.date_ymd) as date_ymd,
			json_agg(ts.hour_0_23 ORDER BY ts.date_ymd, ts.hour_0_23) as hours,
			r.created_at,
			r.updated_at
		`).
		Joins("JOIN spaces s ON r.space_id = s.id").
		Joins("JOIN users u ON r.user_id = u.id").
		Joins("LEFT JOIN time_slots ts ON ts.reservation_id = r.id").
		Where("r.id = ?", id).
		Group("r.id, r.space_id, s.name, r.user_id, u.name, u.email, u.phone, r.notice_status, r.payment_status, r.total_price, r.notes, r.created_at, r.updated_at").
		Scan(&row).Error

	thisUserID := r.Context().Value("userID").(string)
	userID := row.UserID
	if userID != "" && userID != thisUserID {
		spaceIDInt := row.SpaceID
		if !utils.IsSpaceAdmin(h.DB, thisUserID, spaceIDInt) {
			utils.RespondError(w, http.StatusForbidden, "User is not an admin of the space", nil)
			return
		}
	}

	if err != nil {
		if err == gorm.ErrRecordNotFound {
			utils.RespondError(w, http.StatusNotFound, "Reservation not found", nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to query reservation", err)
		return
	}

	var hours []int
	if row.Hours != "" {
		if err := json.Unmarshal([]byte(row.Hours), &hours); err != nil {
			utils.RespondError(w, http.StatusInternalServerError, "Failed to parse hours", err)
			return
		}
	}

	summary := models.ReservationSummary{
		ID:            row.ID,
		SpaceID:       row.SpaceID,
		SpaceName:     row.SpaceName,
		UserID:        row.UserID,
		UserName:      row.UserName,
		UserEmail:     row.UserEmail,
		NoticeStatus:  row.NoticeStatus,
		PaymentStatus: row.PaymentStatus,
		DateYMD:       row.DateYMD,
		Hours:         hours,
		TotalPrice:    row.TotalPrice,
		CreatedAt:     row.CreatedAt,
		UpdatedAt:     row.UpdatedAt,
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

	// Check if space exists and is active
	var space models.Space
	if err := h.DB.First(&space, req.SpaceID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			utils.RespondError(w, http.StatusNotFound, "Space not found", nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to verify space", err)
		return
	}
	if !space.IsActive {
		utils.RespondError(w, http.StatusBadRequest, "Cannot make reservation for inactive space", nil)
		return
	}

	thisUserID, ok := GetUserID(r.Context())
	if !ok {
		utils.RespondError(w, http.StatusUnauthorized, "User ID not found in context", nil)
		return
	}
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
	var reservationID int64
	var totalPrice float64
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
			totalPrice += slot.Price
		}

		// Create reservation record
		reservation := models.Reservation{
			SpaceID:       req.SpaceID,
			UserID:        req.UserID,
			NoticeStatus:  models.ReservationNoticeStatusUnsent,
			PaymentStatus: models.PaymentStatusPending,
			TotalPrice:    totalPrice,
		}
		if req.Notes != "" {
			reservation.Notes = &req.Notes
		}

		if err := tx.Create(&reservation).Error; err != nil {
			return err
		}
		reservationID = reservation.ID

		// Update slots to reserved status and link to reservation
		updates := map[string]interface{}{
			"status":         models.SlotStatusReserved,
			"reservation_id": reservationID,
		}

		if err := tx.Model(&models.TimeSlot{}).Where("id IN ?", slotIDs).Updates(updates).Error; err != nil {
			return err
		}
		slog.Info("Created reservation", "UserID", req.UserID, "reservation_id", reservationID, "slot_ids", slotIDs)
		// Send PostgreSQL NOTIFY after successful creation
		// Prepare notification payload with reservation info
		notifyPayload := models.NotificationPayload{
			ReservationID: reservationID,
		}
		payloadJSON, err := json.Marshal(notifyPayload)
		if err == nil {
			// Execute pg_notify within the transaction
			// GORM uses ? as placeholder, which will be converted to $1 for PostgreSQL
			if err := tx.Exec("SELECT pg_notify('reservation_created', ?)", string(payloadJSON)).Error; err != nil {
				// Log error but don't fail the transaction
				// Notification failure will be handled by the worker polling mechanism
				slog.Error("Failed to send notification", "error", err)
			}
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
		ID            int64
		SpaceID       int64
		SpaceName     string
		UserID        string
		UserName      string
		UserEmail     string
		UserPhone     *string
		NoticeStatus  string
		PaymentStatus string
		Notes         *string
		DateYMD       string
		Hours         string
		TotalPrice    float64
		CreatedAt     time.Time
		UpdatedAt     time.Time
	}

	var row ReservationRow
	err = h.DB.Table("reservations r").
		Select(`
			r.id,
			r.space_id,
			s.name as space_name,
			r.user_id,
			u.name as user_name,
			u.email as user_email,
			u.phone as user_phone,
			r.notice_status,
			r.payment_status,
			r.total_price,
			r.notes,
			MIN(ts.date_ymd) as date_ymd,
			json_agg(ts.hour_0_23 ORDER BY ts.date_ymd, ts.hour_0_23) as hours,
			r.created_at,
			r.updated_at
		`).
		Joins("JOIN spaces s ON r.space_id = s.id").
		Joins("JOIN users u ON r.user_id = u.id").
		Joins("LEFT JOIN time_slots ts ON ts.reservation_id = r.id").
		Where("r.id = ?", reservationID).
		Group("r.id, r.space_id, s.name, r.user_id, u.name, u.email, u.phone, r.notice_status, r.payment_status, r.total_price, r.notes, r.created_at, r.updated_at").
		Scan(&row).Error

	if err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to fetch created reservation", err)
		return
	}

	var hours []int
	if row.Hours != "" {
		if err := json.Unmarshal([]byte(row.Hours), &hours); err != nil {
			utils.RespondError(w, http.StatusInternalServerError, "Failed to parse hours", err)
			return
		}
	}

	summary := models.ReservationSummary{
		ID:            row.ID,
		SpaceID:       row.SpaceID,
		SpaceName:     row.SpaceName,
		UserID:        row.UserID,
		UserName:      row.UserName,
		UserEmail:     row.UserEmail,
		NoticeStatus:  row.NoticeStatus,
		PaymentStatus: row.PaymentStatus,
		DateYMD:       row.DateYMD,
		Hours:         hours,
		TotalPrice:    row.TotalPrice,
		CreatedAt:     row.CreatedAt,
		UpdatedAt:     row.UpdatedAt,
	}

	if row.UserPhone != nil {
		summary.UserPhone = *row.UserPhone
	}
	if row.Notes != nil {
		summary.Notes = *row.Notes
	}

	utils.RespondJSON(w, http.StatusCreated, summary)
}

// UpdateReservation handles PUT /api/reservations/{id}
// Note: Admin cannot update reservation slots, only can delete reservation to change slots
func (h *ReservationsHandler) UpdateReservation(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	idStr := vars["id"]

	if idStr == "" {
		utils.RespondError(w, http.StatusBadRequest, "Reservation ID is required", nil)
		return
	}

	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid reservation ID", err)
		return
	}

	var req models.UpdateReservationRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Get reservation to check space_id
	var reservation models.Reservation
	if err := h.DB.First(&reservation, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			utils.RespondError(w, http.StatusNotFound, "Reservation not found", nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to query reservation", err)
		return
	}

	// if user is not an admin of the space, return error
	userID, ok := GetUserID(r.Context())
	if !ok {
		utils.RespondError(w, http.StatusUnauthorized, "User ID not found in context", nil)
		return
	}
	if !utils.RequireSpaceAdmin(w, h.DB, userID, reservation.SpaceID) {
		return
	}

	// Build update map
	updates := make(map[string]interface{})
	if req.Notes != nil {
		if *req.Notes == "" {
			updates["notes"] = nil
		} else {
			updates["notes"] = *req.Notes
		}
	}
	if req.PaymentStatus != nil && *req.PaymentStatus != "" {
		updates["payment_status"] = models.PaymentStatus(*req.PaymentStatus)
	}
	// if req.Status != nil && *req.Status != "" {
	// 	updates["notice_status"] = models.ReservationNoticeStatus(*req.Status)
	// }

	if len(updates) == 0 {
		utils.RespondError(w, http.StatusBadRequest, "No fields to update", nil)
		return
	}

	result := h.DB.Model(&models.Reservation{}).Where("id = ?", id).Updates(updates)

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
		ID            int64
		SpaceID       int64
		SpaceName     string
		UserID        string
		UserName      string
		UserEmail     string
		UserPhone     *string
		NoticeStatus  string
		PaymentStatus string
		Notes         *string
		DateYMD       string
		Hours         string
		TotalPrice    float64
		CreatedAt     time.Time
		UpdatedAt     time.Time
	}

	var row ReservationRow
	err = h.DB.Table("reservations r").
		Select(`
			r.id,
			r.space_id,
			s.name as space_name,
			r.user_id,
			u.name as user_name,
			u.email as user_email,
			u.phone as user_phone,
			r.notice_status,
			r.payment_status,
			r.total_price,
			r.notes,
			MIN(ts.date_ymd) as date_ymd,
			json_agg(ts.hour_0_23 ORDER BY ts.date_ymd, ts.hour_0_23) as hours,
			r.created_at,
			r.updated_at
		`).
		Joins("JOIN spaces s ON r.space_id = s.id").
		Joins("JOIN users u ON r.user_id = u.id").
		Joins("LEFT JOIN time_slots ts ON ts.reservation_id = r.id").
		Where("r.id = ?", id).
		Group("r.id, r.space_id, s.name, r.user_id, u.name, u.email, u.phone, r.notice_status, r.payment_status, r.total_price, r.notes, r.created_at, r.updated_at").
		Scan(&row).Error

	if err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to fetch updated reservation", err)
		return
	}

	var hours []int
	if row.Hours != "" {
		if err := json.Unmarshal([]byte(row.Hours), &hours); err != nil {
			utils.RespondError(w, http.StatusInternalServerError, "Failed to parse hours", err)
			return
		}
	}

	summary := models.ReservationSummary{
		ID:            row.ID,
		SpaceID:       row.SpaceID,
		SpaceName:     row.SpaceName,
		UserID:        row.UserID,
		UserName:      row.UserName,
		UserEmail:     row.UserEmail,
		NoticeStatus:  row.NoticeStatus,
		PaymentStatus: row.PaymentStatus,
		DateYMD:       row.DateYMD,
		Hours:         hours,
		TotalPrice:    row.TotalPrice,
		CreatedAt:     row.CreatedAt,
		UpdatedAt:     row.UpdatedAt,
	}

	if row.UserPhone != nil {
		summary.UserPhone = *row.UserPhone
	}
	if row.Notes != nil {
		summary.Notes = *row.Notes
	}

	utils.RespondJSON(w, http.StatusOK, summary)
}

// DeleteReservation handles DELETE /api/reservations/{id}
// Users can only delete their own reservations if payment_status is pending
// Admins can delete any reservation
func (h *ReservationsHandler) DeleteReservation(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	idStr := vars["id"]

	if idStr == "" {
		utils.RespondError(w, http.StatusBadRequest, "Reservation ID is required", nil)
		return
	}

	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid reservation ID", err)
		return
	}

	var req models.DeleteReservationRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Get reservation
	var reservation models.Reservation
	if err := h.DB.First(&reservation, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			utils.RespondError(w, http.StatusNotFound, "Reservation not found", nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to get reservation", err)
		return
	}

	userID, ok := GetUserID(r.Context())
	if !ok {
		utils.RespondError(w, http.StatusUnauthorized, "User ID not found in context", nil)
		return
	}
	isAdmin := utils.IsSpaceAdmin(h.DB, userID, reservation.SpaceID)

	// Check permissions: users can only delete their own pending reservations
	if !isAdmin {
		if reservation.UserID != userID {
			utils.RespondError(w, http.StatusForbidden, "You are not allowed to delete this reservation", nil)
			return
		}
		if reservation.PaymentStatus != models.PaymentStatusPending {
			utils.RespondError(w, http.StatusForbidden, "You can only delete reservations with pending payment status", nil)
			return
		}
	}

	// Begin transaction to delete reservation and release slots
	var slotsReleased int64
	err = h.DB.Transaction(func(tx *gorm.DB) error {
		// Release all slots associated with this reservation
		result := tx.Model(&models.TimeSlot{}).
			Where("reservation_id = ?", id).
			Updates(map[string]interface{}{
				"status":         models.SlotStatusAvailable,
				"reservation_id": nil,
			})

		if result.Error != nil {
			return result.Error
		}
		slotsReleased = result.RowsAffected

		// Delete the reservation record
		if err := tx.Delete(&reservation).Error; err != nil {
			return err
		}

		return nil
	})

	if err != nil {
		slog.Error("Failed to delete reservation", "error", err)
		utils.RespondError(w, http.StatusInternalServerError, "Failed to delete reservation", err)
		return
	}
	slog.Info("Reservation deleted", "user_id", userID, "reservation_id", id, "slots_released", slotsReleased)

	utils.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"message":        "Reservation deleted successfully",
		"slots_released": slotsReleased,
	})
}
