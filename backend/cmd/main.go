package main

import (
	"log"
	"net/http"
	"os"
	"spaceReservation/internal/config"
	"spaceReservation/internal/db"
	"spaceReservation/internal/handlers"

	"github.com/gorilla/mux"
	"github.com/rs/cors"
)

func main() {
	// Load environment variables from .env if exists
	loadEnvFile(".env")

	// Load configuration
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load configuration: %v", err)
	}

	// Connect to database
	database, err := db.Connect(cfg.GetDSN())
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer database.Close()

	// Initialize database schema
	if err := database.InitSchema(); err != nil {
		log.Fatalf("Failed to initialize database schema: %v", err)
	}

	// Create router
	router := mux.NewRouter()

	// API routes
	api := router.PathPrefix("/api").Subrouter()

	// Get GORM DB instance
	gormDB := database.DB

	// Spaces endpoints
	spacesHandler := handlers.NewSpacesHandler(gormDB)
	api.HandleFunc("/spaces", spacesHandler.ListSpaces).Methods("GET")
	api.HandleFunc("/spaces", spacesHandler.CreateSpace).Methods("POST")
	api.HandleFunc("/spaces/{id}", spacesHandler.GetSpace).Methods("GET")
	api.HandleFunc("/spaces/{id}", spacesHandler.UpdateSpace).Methods("PUT")
	api.HandleFunc("/spaces/{id}", spacesHandler.DeleteSpace).Methods("DELETE")

	// Users endpoints
	usersHandler := handlers.NewUsersHandler(gormDB)
	api.HandleFunc("/users", usersHandler.ListUsers).Methods("GET")
	api.HandleFunc("/users", usersHandler.CreateUser).Methods("POST")
	api.HandleFunc("/users/{id}", usersHandler.GetUser).Methods("GET")
	api.HandleFunc("/users/{id}", usersHandler.UpdateUser).Methods("PUT")
	api.HandleFunc("/users/{id}", usersHandler.DeleteUser).Methods("DELETE")

	// Time slots endpoints
	slotsHandler := handlers.NewSlotsHandler(gormDB)
	api.HandleFunc("/slots", slotsHandler.ListSlots).Methods("GET")
	api.HandleFunc("/slots/batch", slotsHandler.CreateSlotsBatch).Methods("POST")
	api.HandleFunc("/slots/batch", slotsHandler.BatchUpdateSlots).Methods("PUT")
	api.HandleFunc("/slots/{id}", slotsHandler.GetSlot).Methods("GET")
	api.HandleFunc("/slots/{id}", slotsHandler.UpdateSlot).Methods("PUT")
	api.HandleFunc("/slots/{id}", slotsHandler.DeleteSlot).Methods("DELETE")

	// Reservations endpoints
	reservationsHandler := handlers.NewReservationsHandler(gormDB)
	api.HandleFunc("/reservations", reservationsHandler.ListReservations).Methods("GET")
	api.HandleFunc("/reservations", reservationsHandler.CreateReservation).Methods("POST")
	api.HandleFunc("/reservations/release", reservationsHandler.ReleaseSlots).Methods("POST")
	api.HandleFunc("/reservations/{ref}", reservationsHandler.GetReservation).Methods("GET")
	api.HandleFunc("/reservations/{ref}", reservationsHandler.UpdateReservation).Methods("PUT")
	api.HandleFunc("/reservations/{ref}", reservationsHandler.DeleteReservation).Methods("DELETE")

	// Health check endpoint
	router.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"status":"healthy"}`))
	}).Methods("GET")

	// Configure CORS
	corsHandler := cors.New(cors.Options{
		AllowedOrigins:   cfg.CORS.AllowedOrigins,
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-CSRF-Token"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	})

	handler := corsHandler.Handler(router)

	// Start server
	addr := cfg.GetServerAddress()
	log.Printf("Starting server on %s", addr)
	log.Printf("Allowed CORS origins: %v", cfg.CORS.AllowedOrigins)

	if err := http.ListenAndServe(addr, handler); err != nil {
		log.Fatalf("Server failed to start: %v", err)
	}
}

// loadEnvFile loads environment variables from a file
func loadEnvFile(filename string) {
	data, err := os.ReadFile(filename)
	if err != nil {
		// .env file is optional
		return
	}

	lines := splitLines(string(data))
	for _, line := range lines {
		line = trimSpace(line)
		if line == "" || startsWithHash(line) {
			continue
		}

		parts := splitOnEquals(line)
		if len(parts) != 2 {
			continue
		}

		key := trimSpace(parts[0])
		value := trimSpace(parts[1])

		// Remove quotes if present
		if len(value) >= 2 && value[0] == '"' && value[len(value)-1] == '"' {
			value = value[1 : len(value)-1]
		}

		os.Setenv(key, value)
	}

	log.Printf("Loaded environment variables from %s", filename)
}

// Helper functions for string manipulation
func splitLines(s string) []string {
	var lines []string
	var current string
	for _, ch := range s {
		if ch == '\n' {
			lines = append(lines, current)
			current = ""
		} else if ch != '\r' {
			current += string(ch)
		}
	}
	if current != "" {
		lines = append(lines, current)
	}
	return lines
}

func trimSpace(s string) string {
	start := 0
	end := len(s)

	for start < end && isWhitespace(s[start]) {
		start++
	}
	for end > start && isWhitespace(s[end-1]) {
		end--
	}

	return s[start:end]
}

func isWhitespace(ch byte) bool {
	return ch == ' ' || ch == '\t' || ch == '\n' || ch == '\r'
}

func startsWithHash(s string) bool {
	return len(s) > 0 && s[0] == '#'
}

func splitOnEquals(s string) []string {
	for i := 0; i < len(s); i++ {
		if s[i] == '=' {
			return []string{s[:i], s[i+1:]}
		}
	}
	return []string{s}
}
