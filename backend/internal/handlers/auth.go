package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"spaceReservation/internal/models"
	"spaceReservation/internal/utils"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// AuthHandler handles all auth-related endpoints
type AuthHandler struct {
	DB             *gorm.DB
	accessTokenMap map[string]string
}

// LineVerifyResponse represents the response from LINE token verification API
type LineVerifyResponse struct {
	Scope     string `json:"scope"`
	ClientID  string `json:"client_id"`
	ExpiresIn int    `json:"expires_in"`
}

// LineProfileResponse represents the response from LINE profile API
type LineProfileResponse struct {
	UserID        string `json:"userId"`
	DisplayName   string `json:"displayName"`
	PictureURL    string `json:"pictureUrl,omitempty"`
	StatusMessage string `json:"statusMessage,omitempty"`
}

func NewAuthHandler(db *gorm.DB) *AuthHandler {
	return &AuthHandler{DB: db, accessTokenMap: make(map[string]string)}
}

func (h *AuthHandler) AuthMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			utils.RespondError(w, http.StatusUnauthorized, "Authorization header required", nil)
			return
		}

		// Extract token from "Bearer {token}" format
		const bearerPrefix = "Bearer "
		if len(authHeader) < len(bearerPrefix) || authHeader[:len(bearerPrefix)] != bearerPrefix {
			utils.RespondError(w, http.StatusUnauthorized, "Invalid authorization format", nil)
			return
		}
		token := authHeader[len(bearerPrefix):]

		// Verify token exists in map
		userID, ok := h.accessTokenMap[token]
		if !ok {
			utils.RespondError(w, http.StatusUnauthorized, "Invalid or expired token", nil)
			return
		}

		// Optional: Add user ID to request context for later use
		// User ID is logged by request logging middleware
		ctx := context.WithValue(r.Context(), "userID", userID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req models.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.RespondError(w, http.StatusBadRequest, "Invalid request body", err)
		return
	}

	// Validate required fields
	if req.Token == "" {
		utils.RespondError(w, http.StatusBadRequest, "Code is required", nil)
		return
	}

	// Validate token with line login api
	token, err := h.lineVerifyToken(req.Token)
	if err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to verify token", err)
		return
	}
	// get user profile with token
	userProfile, err := h.lineGetUserProfile(token)
	if err != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Failed to get user profile", err)
		return
	}

	// Find or create user in database
	var user models.User
	result := h.DB.Where("id = ?", userProfile.UserID).First(&user)

	if result.Error == gorm.ErrRecordNotFound {
		// Create new user
		user = models.User{
			ID:         userProfile.UserID,
			Name:       userProfile.DisplayName,
			PictureURL: &userProfile.PictureURL,
		}
		if err := h.DB.Create(&user).Error; err != nil {
			utils.RespondError(w, http.StatusInternalServerError, "Failed to create user", err)
			return
		}
	} else if result.Error != nil {
		utils.RespondError(w, http.StatusInternalServerError, "Database error", result.Error)
		return
	}

	// create uuid for access token
	accessToken := uuid.New().String()
	h.accessTokenMap[accessToken] = user.ID

	// Return user info and token
	utils.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"user":  user,
		"token": accessToken,
	})
	slog.Info("User authenticated", "user_id", user.ID, "access_token", accessToken)
}

func (h *AuthHandler) lineVerifyToken(token string) (string, error) {
	// Verify token with LINE API
	url := fmt.Sprintf("https://api.line.me/oauth2/v2.1/verify?access_token=%s", token)

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Get(url)
	if err != nil {
		return "", fmt.Errorf("failed to verify token: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("token verification failed: status=%d, body=%s", resp.StatusCode, string(body))
	}

	var verifyResp LineVerifyResponse
	if err := json.NewDecoder(resp.Body).Decode(&verifyResp); err != nil {
		return "", fmt.Errorf("failed to decode verify response: %w", err)
	}

	slog.Info("Token verified", "token", token)
	// Token is valid, return it for subsequent use
	return token, nil
}

func (h *AuthHandler) lineGetUserProfile(token string) (*LineProfileResponse, error) {
	// Get user profile with access token
	url := "https://api.line.me/v2/profile"

	client := &http.Client{Timeout: 10 * time.Second}
	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Authorization", fmt.Sprintf("Bearer %s", token))

	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to get user profile: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("get profile failed: status=%d, body=%s", resp.StatusCode, string(body))
	}

	var profile LineProfileResponse
	if err := json.NewDecoder(resp.Body).Decode(&profile); err != nil {
		return nil, fmt.Errorf("failed to decode profile response: %w", err)
	}

	slog.Info("User profile retrieved", "user_id", profile.UserID, "display_name", profile.DisplayName)
	return &profile, nil
}
