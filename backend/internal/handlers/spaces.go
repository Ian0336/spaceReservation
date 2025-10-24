package handlers

import (
	"encoding/json"
	"net/http"
	"spaceReservation/internal/models"
	"strconv"

	"github.com/gorilla/mux"
	"gorm.io/gorm"
)

// SpacesHandler handles all space-related endpoints
type SpacesHandler struct {
	DB *gorm.DB
}

// NewSpacesHandler creates a new spaces handler
func NewSpacesHandler(db *gorm.DB) *SpacesHandler {
	return &SpacesHandler{DB: db}
}

// ListSpaces handles GET /api/spaces
func (h *SpacesHandler) ListSpaces(w http.ResponseWriter, r *http.Request) {
	// Query parameters
	activeOnly := r.URL.Query().Get("active_only") == "true"

	var spaces []models.Space
	query := h.DB.Order("name ASC")

	if activeOnly {
		query = query.Where("is_active = ?", true)
	}

	if err := query.Find(&spaces).Error; err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to query spaces", err)
		return
	}

	respondJSON(w, http.StatusOK, spaces)
}

// GetSpace handles GET /api/spaces/{id}
func (h *SpacesHandler) GetSpace(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid space ID", err)
		return
	}

	var space models.Space
	if err := h.DB.First(&space, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			respondError(w, http.StatusNotFound, "Space not found", nil)
			return
		}
		respondError(w, http.StatusInternalServerError, "Failed to query space", err)
		return
	}

	respondJSON(w, http.StatusOK, space)
}

// CreateSpace handles POST /api/spaces
func (h *SpacesHandler) CreateSpace(w http.ResponseWriter, r *http.Request) {
	var req models.CreateSpaceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Validate required fields
	if req.Name == "" {
		respondError(w, http.StatusBadRequest, "Name is required", nil)
		return
	}
	if req.Timezone == "" {
		req.Timezone = "Asia/Taipei"
	}

	space := models.Space{
		Name:     req.Name,
		Timezone: req.Timezone,
	}

	if req.Address != "" {
		space.Address = &req.Address
	}
	if req.Capacity != 0 {
		space.Capacity = &req.Capacity
	}
	if req.Meta != "" {
		space.Meta = req.Meta
	} else {
		space.Meta = "{}"
	}

	if err := h.DB.Create(&space).Error; err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create space", err)
		return
	}

	respondJSON(w, http.StatusCreated, space)
}

// UpdateSpace handles PUT /api/spaces/{id}
func (h *SpacesHandler) UpdateSpace(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid space ID", err)
		return
	}

	var req models.UpdateSpaceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Find the space first
	var space models.Space
	if err := h.DB.First(&space, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			respondError(w, http.StatusNotFound, "Space not found", nil)
			return
		}
		respondError(w, http.StatusInternalServerError, "Failed to find space", err)
		return
	}

	// Build update map
	updates := make(map[string]interface{})
	if req.Name != nil {
		updates["name"] = *req.Name
	}
	if req.Timezone != nil {
		updates["timezone"] = *req.Timezone
	}
	if req.IsActive != nil {
		updates["is_active"] = *req.IsActive
	}
	if req.Address != nil {
		updates["address"] = *req.Address
	}
	if req.Capacity != nil {
		updates["capacity"] = *req.Capacity
	}
	if req.Meta != nil {
		updates["meta"] = *req.Meta
	}

	if len(updates) == 0 {
		respondError(w, http.StatusBadRequest, "No fields to update", nil)
		return
	}

	// Update the space
	if err := h.DB.Model(&space).Updates(updates).Error; err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update space", err)
		return
	}

	// Fetch the updated record
	if err := h.DB.First(&space, id).Error; err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch updated space", err)
		return
	}

	respondJSON(w, http.StatusOK, space)
}

// DeleteSpace handles DELETE /api/spaces/{id}
func (h *SpacesHandler) DeleteSpace(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid space ID", err)
		return
	}

	result := h.DB.Delete(&models.Space{}, id)
	if result.Error != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete space", result.Error)
		return
	}

	if result.RowsAffected == 0 {
		respondError(w, http.StatusNotFound, "Space not found", nil)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Space deleted successfully"})
}
