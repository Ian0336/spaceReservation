package main

import (
	"log"
	"log/slog"
	"net/http"
	"os"
	"spaceReservation/internal/config"
	"spaceReservation/internal/db"
	"spaceReservation/internal/handlers"
	"spaceReservation/internal/logger"
	"spaceReservation/internal/middleware"
	"spaceReservation/internal/workers"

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

	// Initialize logger
	logCloser, err := logger.Init(
		cfg.Logging.Level,
		cfg.Logging.Format,
		cfg.Logging.Output,
		cfg.Logging.FilePath,
	)
	if err != nil {
		log.Fatalf("Failed to initialize logger: %v", err)
	}
	if logCloser != nil {
		defer logCloser.Close()
	}

	slog.Info("Logger initialized",
		"level", cfg.Logging.Level,
		"format", cfg.Logging.Format,
		"output", cfg.Logging.Output,
	)

	// Connect to database
	database, err := db.Connect(cfg.GetDSN())
	if err != nil {
		slog.Error("Failed to connect to database", "error", err)
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer database.Close()

	// Initialize database schema
	if err := database.InitSchema(); err != nil {
		slog.Error("Failed to initialize database schema", "error", err)
		log.Fatalf("Failed to initialize database schema: %v", err)
	}

	// Create router
	router := mux.NewRouter()

	// Initialize rate limiter if enabled
	var rateLimiter *middleware.RateLimiter
	if cfg.RateLimit.Enabled {
		// Calculate requests per second from window and requests
		requestsPerSecond := float64(cfg.RateLimit.Requests) / float64(cfg.RateLimit.Window)
		// Burst allows short bursts above the rate (set to same as requests for simplicity)
		burst := cfg.RateLimit.Requests
		rateLimiter = middleware.NewRateLimiter(requestsPerSecond, burst)
		slog.Info("Rate limiting enabled",
			"requests", cfg.RateLimit.Requests,
			"window_seconds", cfg.RateLimit.Window,
			"requests_per_second", requestsPerSecond,
			"burst", burst,
		)
	} else {
		slog.Info("Rate limiting disabled")
	}

	// API routes
	api := router.PathPrefix("/api").Subrouter()

	// Apply request logging middleware if enabled
	if cfg.Logging.RequestLog {
		api.Use(middleware.RequestLogMiddleware)
		slog.Info("Request logging middleware enabled")
	}

	// Apply rate limiting middleware to all API routes if enabled
	if rateLimiter != nil {
		api.Use(rateLimiter.Middleware)
	}

	// Get GORM DB instance
	gormDB := database.DB

	// Start message worker to listen for PostgreSQL NOTIFY and poll for unsent reservations
	messageWorker := workers.NewMessageWorker(cfg, gormDB)
	go func() {
		if err := messageWorker.Run(); err != nil {
			slog.Error("Message worker error", "error", err)
		}
	}()
	slog.Info("Message worker started")

	// Auth endpoints
	authHandler := handlers.NewAuthHandler(gormDB)
	api.HandleFunc("/auth/login", authHandler.Login).Methods("POST")

	// LINE handler (for messaging)
	// lineHandler := handlers.NewLineHandler(cfg)

	// Spaces endpoints
	spacesHandler := handlers.NewSpacesHandler(gormDB)
	spacesAPI := api.PathPrefix("/spaces").Subrouter()
	spacesAPI.Use(authHandler.AuthMiddleware)
	spacesAPI.HandleFunc("", spacesHandler.ListSpaces).Methods("GET")
	// spacesAPI.HandleFunc("", spacesHandler.CreateSpace).Methods("POST")
	spacesAPI.HandleFunc("/{id}", spacesHandler.GetSpace).Methods("GET")
	// spacesAPI.HandleFunc("/{id}", spacesHandler.UpdateSpace).Methods("PUT")
	// spacesAPI.HandleFunc("/{id}", spacesHandler.DeleteSpace).Methods("DELETE")

	// Users endpoints
	usersHandler := handlers.NewUsersHandler(gormDB)
	usersAPI := api.PathPrefix("/users").Subrouter()
	usersAPI.Use(authHandler.AuthMiddleware)
	usersAPI.HandleFunc("/me", usersHandler.GetMe).Methods("GET")
	usersAPI.HandleFunc("/admin", usersHandler.IsAdmin).Methods("GET")
	usersAPI.HandleFunc("/{id}", usersHandler.UpdateUser).Methods("PUT")
	// usersAPI.HandleFunc("", usersHandler.ListUsers).Methods("GET")
	// usersAPI.HandleFunc("", usersHandler.CreateUser).Methods("POST")
	// usersAPI.HandleFunc("/{id}", usersHandler.DeleteUser).Methods("DELETE")

	// Time slots endpoints
	slotsHandler := handlers.NewSlotsHandler(gormDB)
	slotsAPI := api.PathPrefix("/slots").Subrouter()
	slotsAPI.Use(authHandler.AuthMiddleware)
	slotsAPI.HandleFunc("", slotsHandler.ListSlots).Methods("GET")
	slotsAPI.HandleFunc("/batch", slotsHandler.CreateSlotsBatch).Methods("POST")
	slotsAPI.HandleFunc("/batch", slotsHandler.BatchUpdateSlots).Methods("PUT") // Batch update slots of the same space
	// slotsAPI.HandleFunc("/{id}", slotsHandler.GetSlot).Methods("GET")
	slotsAPI.HandleFunc("/{id}", slotsHandler.UpdateSlot).Methods("PUT")
	// slotsAPI.HandleFunc("/{id}", slotsHandler.DeleteSlot).Methods("DELETE")

	// Reservations endpoints
	reservationsHandler := handlers.NewReservationsHandler(gormDB)
	reservationsAPI := api.PathPrefix("/reservations").Subrouter()
	reservationsAPI.Use(authHandler.AuthMiddleware)
	reservationsAPI.HandleFunc("", reservationsHandler.ListReservations).Methods("GET")
	reservationsAPI.HandleFunc("", reservationsHandler.CreateReservation).Methods("POST")
	reservationsAPI.HandleFunc("/{id}", reservationsHandler.GetReservation).Methods("GET")
	reservationsAPI.HandleFunc("/{id}", reservationsHandler.UpdateReservation).Methods("PUT")
	reservationsAPI.HandleFunc("/{id}", reservationsHandler.DeleteReservation).Methods("DELETE")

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
	slog.Info("Starting server", "address", addr)
	slog.Info("CORS configuration", "allowed_origins", cfg.CORS.AllowedOrigins)

	if err := http.ListenAndServe(addr, handler); err != nil {
		slog.Error("Server failed to start", "error", err)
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

	slog.Debug("Loaded environment variables", "file", filename)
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
