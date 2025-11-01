package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"spaceReservation/internal/models"
	"spaceReservation/internal/utils"
	"strconv"

	"github.com/gorilla/mux"
	"gorm.io/gorm"
)

// SlotsHandler handles all time slot-related endpoints
type SlotsHandler struct {
	DB *gorm.DB
}

// NewSlotsHandler creates a new slots handler
func NewSlotsHandler(db *gorm.DB) *SlotsHandler {
	return &SlotsHandler{DB: db}
}

// ListSlots handles GET /api/slots
// Query params: space_id, date_ymd, status, user_id, with_details
func (h *SlotsHandler) ListSlots(w http.ResponseWriter, r *http.Request) {
	spaceID := r.URL.Query().Get("space_id")
	dateYMD := r.URL.Query().Get("date_ymd")
	status := r.URL.Query().Get("status")
	userID := r.URL.Query().Get("user_id")
	withDetails := r.URL.Query().Get("with_details") == "false"

	if spaceID == "" {
		utils.RespondError(w, http.StatusBadRequest, "space_id is required", nil)
		return
	}

	// if admin then return with details
	thisUserID := r.Context().Value("userID").(string)
	spaceIDInt, err := strconv.ParseInt(spaceID, 10, 64)
	if err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid space ID", err)
		return
	}
	log.Println("thisUserID", thisUserID)
	log.Println("spaceIDInt", spaceIDInt)
	log.Println("withDetails", withDetails)
	if !utils.IsSpaceAdmin(h.DB, thisUserID, spaceIDInt) {
		if withDetails {
			utils.RespondError(w, http.StatusForbidden, "User is not an admin of the space", nil)
			return
		}
	}

	if withDetails {
		var slots []models.TimeSlotWithDetails
		query := h.DB.Table("time_slots ts").
			Select(`
				ts.id, ts.space_id, ts.user_id, ts.date_ymd, ts.hour_0_23,
				ts.timezone, ts.status, ts.payment_status, ts.reservation_ref, ts.notes,
				ts.created_at, ts.updated_at,
				s.name as space_name,
				u.name as user_name,
				u.email as user_email,
				u.phone as user_phone
			`).
			Joins("JOIN spaces s ON ts.space_id = s.id").
			Joins("LEFT JOIN users u ON ts.user_id = u.id")

		if spaceID != "" {
			query = query.Where("ts.space_id = ?", spaceID)
		}
		if dateYMD != "" {
			query = query.Where("ts.date_ymd = ?", dateYMD)
		}
		if status != "" {
			query = query.Where("ts.status = ?", status)
		}
		if userID != "" {
			query = query.Where("ts.user_id = ?", userID)
		}

		query = query.Order("ts.date_ymd, ts.hour_0_23")

		if err := query.Scan(&slots).Error; err != nil {
			utils.RespondError(w, http.StatusInternalServerError, "Failed to query slots", err)
			return
		}

		utils.RespondJSON(w, http.StatusOK, slots)
	} else {
		var slots []models.TimeSlot
		query := h.DB.Model(&models.TimeSlot{})

		if spaceID != "" {
			query = query.Where("space_id = ?", spaceID)
		}
		if dateYMD != "" {
			query = query.Where("date_ymd = ?", dateYMD)
		}
		if status != "" {
			query = query.Where("status = ?", status)
		}
		if userID != "" {
			query = query.Where("user_id = ?", userID)
		}

		query = query.Order("date_ymd, hour_0_23")

		if err := query.Find(&slots).Error; err != nil {
			utils.RespondError(w, http.StatusInternalServerError, "Failed to query slots", err)
			return
		}

		utils.RespondJSON(w, http.StatusOK, slots)
	}
}

// GetSlot handles GET /api/slots/{id}
func (h *SlotsHandler) GetSlot(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid slot ID", err)
		return
	}

	var slot models.TimeSlot
	if err := h.DB.First(&slot, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			utils.RespondError(w, http.StatusNotFound, "Slot not found", nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to query slot", err)
		return
	}

	utils.RespondJSON(w, http.StatusOK, slot)
}

// CreateSlotsBatch handles POST /api/slots/batch
// Creates 24 slots (0-23 hours) for a specific space and date
func (h *SlotsHandler) CreateSlotsBatch(w http.ResponseWriter, r *http.Request) {
	var req models.CreateSlotsRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Validate required fields
	if req.SpaceID == 0 {
		utils.RespondError(w, http.StatusBadRequest, "space_id is required", nil)
		return
	}
	if req.DateYMD == "" {
		utils.RespondError(w, http.StatusBadRequest, "date_ymd is required", nil)
		return
	}
	if req.Timezone == "" {
		req.Timezone = "Asia/Taipei"
	}

	// Validate prices array has exactly 24 elements
	if len(req.Prices) != 24 {
		utils.RespondError(w, http.StatusBadRequest, "prices array must contain exactly 24 elements (one for each hour 0-23)", nil)
		return
	}

	// Validate all prices are non-negative
	for i, price := range req.Prices {
		if price < 0 {
			utils.RespondError(w, http.StatusBadRequest, "price at index "+strconv.Itoa(i)+" must be non-negative", nil)
			return
		}
	}

	// Validate user is admin of the space
	userID := r.Context().Value("userID").(string)
	if !utils.RequireSpaceAdmin(w, h.DB, userID, req.SpaceID) {
		return
	}

	// Check if space exists
	var spaceCount int64
	if err := h.DB.Model(&models.Space{}).Where("id = ?", req.SpaceID).Count(&spaceCount).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to verify space", err)
		return
	}
	if spaceCount == 0 {
		utils.RespondError(w, http.StatusBadRequest, "Space does not exist", nil)
		return
	}

	// Create blocked hours map for quick lookup
	blockedMap := make(map[int]bool)
	for _, hour := range req.BlockedHours {
		if hour >= 0 && hour <= 23 {
			blockedMap[hour] = true
		}
	}

	// Check if slots already exist for this date
	var existingCount int64
	h.DB.Model(&models.TimeSlot{}).
		Where("space_id = ? AND date_ymd = ?", req.SpaceID, req.DateYMD).
		Count(&existingCount)

	if existingCount > 0 {
		utils.RespondError(w, http.StatusConflict, "Slots already exist for this date", nil)
		return
	}

	// Begin transaction
	var createdSlots []models.TimeSlot
	err := h.DB.Transaction(func(tx *gorm.DB) error {
		for hour := 0; hour < 24; hour++ {
			status := models.SlotStatusAvailable
			if blockedMap[hour] {
				status = models.SlotStatusBlocked
			}

			// Get price for this hour from the prices array
			price := req.Prices[hour]

			slot := models.TimeSlot{
				SpaceID:  req.SpaceID,
				DateYMD:  req.DateYMD,
				Hour0_23: hour,
				Timezone: req.Timezone,
				Status:   status,
				Price:    price,
			}

			createdSlots = append(createdSlots, slot)
		}

		// Batch insert all slots at once
		if err := tx.Create(&createdSlots).Error; err != nil {
			return err
		}

		return nil
	})

	if err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to create slots", err)
		return
	}

	slotCount := int64(len(createdSlots))

	utils.RespondJSON(w, http.StatusCreated, map[string]interface{}{
		"message":       "Slots created successfully",
		"created_count": slotCount,
		"space_id":      req.SpaceID,
		"date_ymd":      req.DateYMD,
	})
}

// UpdateSlot handles PUT /api/slots/{id}
func (h *SlotsHandler) UpdateSlot(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid slot ID", err)
		return
	}

	var req models.UpdateSlotRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Find the slot first
	var slot models.TimeSlot
	if err := h.DB.First(&slot, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			utils.RespondError(w, http.StatusNotFound, "Slot not found", nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to find slot", err)
		return
	}

	// Get userID from context
	// Validate user is admin of the space
	userID := r.Context().Value("userID").(string)
	if !utils.RequireSpaceAdmin(w, h.DB, userID, req.SpaceID) {
		return
	}

	// Build update map
	updates := make(map[string]interface{})
	if req.Status != nil {
		updates["status"] = *req.Status
	}
	if req.PaymentStatus != nil {
		updates["payment_status"] = *req.PaymentStatus
	}
	if req.Price != nil {
		updates["price"] = *req.Price
	}
	if req.UserID != nil {
		if *req.UserID == "" {
			updates["user_id"] = nil
		} else {
			updates["user_id"] = *req.UserID
		}
	}
	if req.ReservationRef != nil {
		if *req.ReservationRef == "" {
			updates["reservation_ref"] = nil
		} else {
			updates["reservation_ref"] = *req.ReservationRef
		}
	}
	if req.Notes != nil {
		if *req.Notes == "" {
			updates["notes"] = nil
		} else {
			updates["notes"] = *req.Notes
		}
	}

	if len(updates) == 0 {
		utils.RespondError(w, http.StatusBadRequest, "No fields to update", nil)
		return
	}

	// Update the slot
	if err := h.DB.Model(&slot).Updates(updates).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to update slot", err)
		return
	}

	// Fetch the updated record
	if err := h.DB.First(&slot, id).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to fetch updated slot", err)
		return
	}

	utils.RespondJSON(w, http.StatusOK, slot)
}

// BatchUpdateSlots handles PUT /api/slots/batch
// Updates multiple slots with the same values
func (h *SlotsHandler) BatchUpdateSlots(w http.ResponseWriter, r *http.Request) {
	var req models.BatchUpdateSlotsRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	if len(req.SlotIDs) == 0 {
		utils.RespondError(w, http.StatusBadRequest, "slot_ids is required", nil)
		return
	}

	// Validate user is admin of the space
	userID := r.Context().Value("userID").(string)
	if !utils.RequireSpaceAdmin(w, h.DB, userID, req.SpaceID) {
		return
	}

	// Get all slots to verify they exist and check space admin permissions
	var slots []models.TimeSlot
	if err := h.DB.Where("id IN ?", req.SlotIDs).Find(&slots).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to query slots", err)
		return
	}

	if len(slots) == 0 {
		utils.RespondError(w, http.StatusNotFound, "No slots found with provided IDs", nil)
		return
	}

	// Get unique space IDs from the slots
	spaceIDsMap := make(map[int64]bool)
	for _, slot := range slots {
		spaceIDsMap[slot.SpaceID] = true
	}

	// Verify user is admin of all spaces involved
	for spaceID := range spaceIDsMap {
		if err := utils.ValidateSpaceAdmin(h.DB, userID, spaceID); err != nil {
			if err == utils.ErrNotSpaceAdmin {
				utils.RespondError(w, http.StatusForbidden, "User is not an admin of all spaces involved", nil)
				return
			}
			utils.RespondError(w, http.StatusInternalServerError, "Failed to validate admin status", err)
			return
		}
	}

	// Build update map for common fields
	commonUpdates := make(map[string]interface{})
	if req.Status != nil {
		commonUpdates["status"] = *req.Status
	}
	if req.PaymentStatus != nil {
		commonUpdates["payment_status"] = *req.PaymentStatus
	}
	if req.Price != nil {
		commonUpdates["price"] = *req.Price
	}
	if req.UserID != nil {
		if *req.UserID == "" {
			commonUpdates["user_id"] = nil
		} else {
			commonUpdates["user_id"] = *req.UserID
		}
	}
	if req.ReservationRef != nil {
		if *req.ReservationRef == "" {
			commonUpdates["reservation_ref"] = nil
		} else {
			commonUpdates["reservation_ref"] = *req.ReservationRef
		}
	}
	if req.Notes != nil {
		if *req.Notes == "" {
			commonUpdates["notes"] = nil
		} else {
			commonUpdates["notes"] = *req.Notes
		}
	}

	// Check if individual prices are provided
	if req.Prices != nil && len(req.Prices) > 0 {
		// Validate that Prices array length matches SlotIDs length
		if len(req.Prices) != len(req.SlotIDs) {
			utils.RespondError(w, http.StatusBadRequest, "Prices array length must match slot_ids length", nil)
			return
		}

		// Update each slot individually with its specific price
		for i, slotID := range req.SlotIDs {
			updates := make(map[string]interface{})
			for k, v := range commonUpdates {
				updates[k] = v
			}
			// Add individual price
			if req.Prices[i] != nil {
				updates["price"] = *req.Prices[i]
			}

			if len(updates) > 0 {
				if err := h.DB.Model(&models.TimeSlot{}).Where("id = ?", slotID).Updates(updates).Error; err != nil {
					utils.RespondError(w, http.StatusInternalServerError, "Failed to update slot", err)
					return
				}
			}
		}

		utils.RespondJSON(w, http.StatusOK, map[string]interface{}{
			"message":       "Slots updated successfully with individual prices",
			"rows_affected": len(req.SlotIDs),
			"requested_ids": len(req.SlotIDs),
		})
		return
	}

	// No individual prices, use common updates for all slots
	if len(commonUpdates) == 0 {
		utils.RespondError(w, http.StatusBadRequest, "No fields to update", nil)
		return
	}

	// Update all slots with common values
	result := h.DB.Model(&models.TimeSlot{}).Where("id IN ?", req.SlotIDs).Updates(commonUpdates)
	if result.Error != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to update slots", result.Error)
		return
	}

	utils.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"message":       "Slots updated successfully",
		"rows_affected": result.RowsAffected,
		"requested_ids": len(req.SlotIDs),
	})
}

// DeleteSlot handles DELETE /api/slots/{id}
func (h *SlotsHandler) DeleteSlot(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid slot ID", err)
		return
	}

	result := h.DB.Delete(&models.TimeSlot{}, id)
	if result.Error != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to delete slot", result.Error)
		return
	}

	if result.RowsAffected == 0 {
		utils.RespondError(w, http.StatusNotFound, "Slot not found", nil)
		return
	}

	utils.RespondJSON(w, http.StatusOK, map[string]string{"message": "Slot deleted successfully"})
}
