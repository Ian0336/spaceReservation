package handlers

import (
	"encoding/json"
	"net/http"
	"spaceReservation/internal/models"
	"spaceReservation/internal/utils"
	"strconv"

	"github.com/gorilla/mux"
	"gorm.io/gorm"
)

// UsersHandler handles all user-related endpoints
type UsersHandler struct {
	DB *gorm.DB
}

// NewUsersHandler creates a new users handler
func NewUsersHandler(db *gorm.DB) *UsersHandler {
	return &UsersHandler{DB: db}
}

// ListUsers handles GET /api/users
func (h *UsersHandler) ListUsers(w http.ResponseWriter, r *http.Request) {
	// Query parameters for filtering
	email := r.URL.Query().Get("email")
	phone := r.URL.Query().Get("phone")

	var users []models.User
	query := h.DB.Order("created_at DESC")

	if email != "" {
		query = query.Where("email = ?", email)
	}
	if phone != "" {
		query = query.Where("phone = ?", phone)
	}

	if err := query.Find(&users).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to query users", err)
		return
	}

	utils.RespondJSON(w, http.StatusOK, users)
}

// GetUser handles GET /api/users/{id}
func (h *UsersHandler) GetUser(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]
	userID, ok := GetUserID(r.Context())
	if !ok {
		utils.RespondError(w, http.StatusUnauthorized, "User ID not found in context", nil)
		return
	}
	if id == "" {
		id = userID
	}

	if id == "" {
		utils.RespondError(w, http.StatusBadRequest, "User ID is required", nil)
		return
	}

	if id != userID {
		utils.RespondError(w, http.StatusForbidden, "You are not allowed to get this user", nil)
		return
	}

	var user models.User
	if err := h.DB.First(&user, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			utils.RespondError(w, http.StatusNotFound, "User not found", nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to query user", err)
		return
	}

	utils.RespondJSON(w, http.StatusOK, user)
}

func (h *UsersHandler) GetMe(w http.ResponseWriter, r *http.Request) {
	_, ok := GetUserID(r.Context())
	if !ok {
		utils.RespondError(w, http.StatusUnauthorized, "User ID not found in context", nil)
		return
	}
	h.GetUser(w, r)
}

func (h *UsersHandler) IsAdmin(w http.ResponseWriter, r *http.Request) {
	spaceID := r.URL.Query().Get("space_id")
	if spaceID == "" {
		utils.RespondError(w, http.StatusBadRequest, "Space ID is required", nil)
		return
	}
	spaceIDInt, err := strconv.ParseInt(spaceID, 10, 64)
	if err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid space ID", err)
		return
	}
	userID, ok := GetUserID(r.Context())
	if !ok {
		utils.RespondError(w, http.StatusUnauthorized, "User ID not found in context", nil)
		return
	}

	if !utils.IsSpaceAdmin(h.DB, userID, spaceIDInt) {
		utils.RespondJSON(w, http.StatusOK, map[string]bool{"is_admin": false})
		return
	}

	utils.RespondJSON(w, http.StatusOK, map[string]bool{"is_admin": true})
}

// CreateUser handles POST /api/users
func (h *UsersHandler) CreateUser(w http.ResponseWriter, r *http.Request) {
	var req models.CreateUserRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Validate required fields
	if req.ID == "" {
		utils.RespondError(w, http.StatusBadRequest, "ID is required", nil)
		return
	}
	if req.Name == "" {
		utils.RespondError(w, http.StatusBadRequest, "Name is required", nil)
		return
	}

	user := models.User{
		ID:   req.ID,
		Name: req.Name,
	}

	if req.Email != "" {
		user.Email = &req.Email
	}

	if req.Phone != "" {
		user.Phone = &req.Phone
	}
	if req.Meta != "" {
		user.Meta = req.Meta
	} else {
		user.Meta = "{}"
	}

	if err := h.DB.Create(&user).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to create user", err)
		return
	}

	utils.RespondJSON(w, http.StatusCreated, user)
}

// UpdateUser handles PUT /api/users/{id}
func (h *UsersHandler) UpdateUser(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]
	if id == "" {
		utils.RespondError(w, http.StatusBadRequest, "User ID is required", nil)
		return
	}

	// if user is not the same as the user ID, return error
	userID, ok := GetUserID(r.Context())
	if !ok {
		utils.RespondError(w, http.StatusUnauthorized, "User ID not found in context", nil)
		return
	}
	if userID != id {
		utils.RespondError(w, http.StatusForbidden, "You are not allowed to update this user", nil)
		return
	}

	var req models.UpdateUserRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Find the user first
	var user models.User
	if err := h.DB.First(&user, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			utils.RespondError(w, http.StatusNotFound, "User not found", nil)
			return
		}
		utils.RespondError(w, http.StatusInternalServerError, "Failed to find user", err)
		return
	}

	// Build update map
	updates := make(map[string]interface{})
	if req.Name != nil {
		updates["name"] = *req.Name
	}
	if req.Email != nil {
		// check it a valid email
		if !utils.IsValidEmail(*req.Email) {
			utils.RespondError(w, http.StatusBadRequest, "Invalid email", nil)
			return
		}
		updates["email"] = *req.Email
	}
	if req.Phone != nil {
		// check it a valid phone number
		if !utils.IsValidPhoneNumber(*req.Phone) {
			utils.RespondError(w, http.StatusBadRequest, "Invalid phone number", nil)
			return
		}
		updates["phone"] = *req.Phone
	}
	if req.Meta != nil {
		updates["meta"] = *req.Meta
	}

	if len(updates) == 0 {
		utils.RespondError(w, http.StatusBadRequest, "No fields to update", nil)
		return
	}

	// Update the user
	if err := h.DB.Model(&user).Updates(updates).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to update user", err)
		return
	}

	// Fetch the updated record
	if err := h.DB.First(&user, "id = ?", id).Error; err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to fetch updated user", err)
		return
	}

	utils.RespondJSON(w, http.StatusOK, user)
}

// DeleteUser handles DELETE /api/users/{id}
func (h *UsersHandler) DeleteUser(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]
	if id == "" {
		utils.RespondError(w, http.StatusBadRequest, "User ID is required", nil)
		return
	}

	result := h.DB.Delete(&models.User{}, id)
	if result.Error != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to delete user", result.Error)
		return
	}

	if result.RowsAffected == 0 {
		utils.RespondError(w, http.StatusNotFound, "User not found", nil)
		return
	}

	utils.RespondJSON(w, http.StatusOK, map[string]string{"message": "User deleted successfully"})
}
