package utils

import (
	"errors"
	"net/http"
	"spaceReservation/internal/models"

	"gorm.io/gorm"
)

var (
	// ErrUserIDRequired is returned when user ID is missing
	ErrUserIDRequired = errors.New("user ID is required")
	// ErrNotSpaceAdmin is returned when user is not an admin of the space
	ErrNotSpaceAdmin = errors.New("user is not an admin of the space")
)

// ValidateSpaceAdmin checks if a user is an admin of a specific space
func ValidateSpaceAdmin(db *gorm.DB, userID string, spaceID int64) error {
	if userID == "" {
		return ErrUserIDRequired
	}

	var admin models.SpaceAdmin
	if err := db.Where("user_id = ? AND space_id = ?", userID, spaceID).First(&admin).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return ErrNotSpaceAdmin
		}
		return err
	}
	if !admin.Enabled {
		return ErrNotSpaceAdmin
	}

	return nil
}

// RequireSpaceAdmin is a helper that validates space admin and responds with error if validation fails
// Returns true if validation passed, false if error response was sent
func RequireSpaceAdmin(w http.ResponseWriter, db *gorm.DB, userID string, spaceID int64) bool {
	if err := ValidateSpaceAdmin(db, userID, spaceID); err != nil {
		if err == ErrUserIDRequired {
			RespondError(w, http.StatusUnauthorized, "User ID is required", nil)
			return false
		}
		if err == ErrNotSpaceAdmin {
			RespondError(w, http.StatusForbidden, "User is not an admin of the space", nil)
			return false
		}
		RespondError(w, http.StatusInternalServerError, "Failed to validate admin status", err)
		return false
	}
	return true
}

func IsSpaceAdmin(db *gorm.DB, userID string, spaceID int64) bool {
	if err := ValidateSpaceAdmin(db, userID, spaceID); err != nil {
		return false
	}
	return true
}
