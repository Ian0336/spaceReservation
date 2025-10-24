package utils

import (
	"encoding/json"
	"log"
	"net/http"
)

// ErrorResponse represents an error response
type ErrorResponse struct {
	Error   string `json:"error"`
	Message string `json:"message,omitempty"`
}

// respondJSON sends a JSON response
func RespondJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(data); err != nil {
		log.Printf("Failed to encode JSON response: %v", err)
	}
}

// respondError sends an error response
func RespondError(w http.ResponseWriter, status int, message string, err error) {
	errResp := ErrorResponse{
		Error: message,
	}
	if err != nil {
		errResp.Message = err.Error()
		log.Printf("Error: %s - %v", message, err)
	} else {
		log.Printf("Error: %s", message)
	}
	RespondJSON(w, status, errResp)
}
