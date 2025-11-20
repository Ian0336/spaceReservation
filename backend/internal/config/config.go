package config

import (
	"fmt"
	"os"
	"strconv"
	"strings"
)

// Config holds all application configuration
type Config struct {
	Database        DatabaseConfig
	Server          ServerConfig
	CORS            CORSConfig
	Line            LineConfig
	RateLimit       RateLimitConfig
	Logging         LoggingConfig
	DefaultTimezone string
}

// DatabaseConfig holds database connection parameters
type DatabaseConfig struct {
	Host     string
	Port     int
	User     string
	Password string
	DBName   string
	SSLMode  string
}

// ServerConfig holds server configuration
type ServerConfig struct {
	Host string
	Port int
}

// CORSConfig holds CORS configuration
type CORSConfig struct {
	AllowedOrigins []string
}

// LineConfig holds LINE configuration
type LineConfig struct {
	AccessToken string
	URL         string
	BankInfo    string
	BankAccount string
}

// RateLimitConfig holds rate limiting configuration
type RateLimitConfig struct {
	Enabled  bool
	Requests int // Number of requests allowed
	Window   int // Time window in seconds
}

// LoggingConfig holds logging configuration
type LoggingConfig struct {
	Level      string // debug, info, warn, error
	Format     string // json, text
	Output     string // stdout, file, both
	FilePath   string // Path to log file (if output includes file)
	RequestLog bool   // Enable request logging middleware
}

// Load reads configuration from environment variables
func Load() (*Config, error) {
	dbPort, err := strconv.Atoi(getEnv("DB_PORT", "5432"))
	if err != nil {
		return nil, fmt.Errorf("invalid DB_PORT: %w", err)
	}

	serverPort, err := strconv.Atoi(getEnv("SERVER_PORT", "8080"))
	if err != nil {
		return nil, fmt.Errorf("invalid SERVER_PORT: %w", err)
	}

	allowedOrigins := strings.Split(getEnv("ALLOWED_ORIGINS", "http://localhost:3000"), ",")
	for i := range allowedOrigins {
		allowedOrigins[i] = strings.TrimSpace(allowedOrigins[i])
	}

	// Rate limiting configuration
	rateLimitEnabled := getEnv("RATE_LIMIT_ENABLED", "true") == "true"
	rateLimitRequests, err := strconv.Atoi(getEnv("RATE_LIMIT_REQUESTS", "100"))
	if err != nil {
		rateLimitRequests = 100
	}
	rateLimitWindow, err := strconv.Atoi(getEnv("RATE_LIMIT_WINDOW", "60"))
	if err != nil {
		rateLimitWindow = 60
	}

	// Logging configuration
	logLevel := strings.ToLower(getEnv("LOG_LEVEL", "info"))
	if logLevel != "debug" && logLevel != "info" && logLevel != "warn" && logLevel != "error" {
		logLevel = "info"
	}
	logFormat := strings.ToLower(getEnv("LOG_FORMAT", "text"))
	if logFormat != "json" && logFormat != "text" {
		logFormat = "text"
	}
	logOutput := strings.ToLower(getEnv("LOG_OUTPUT", "both"))
	if logOutput != "stdout" && logOutput != "file" && logOutput != "both" {
		logOutput = "stdout"
	}
	logFilePath := getEnv("LOG_FILE_PATH", "logs/app.log")
	requestLogEnabled := getEnv("LOG_REQUESTS", "false") == "true"

	return &Config{
		Database: DatabaseConfig{
			Host:     getEnv("DB_HOST", "localhost"),
			Port:     dbPort,
			User:     getEnv("DB_USER", "postgres"),
			Password: getEnv("DB_PASSWORD", "postgres"),
			DBName:   getEnv("DB_NAME", "space_reservation"),
			SSLMode:  getEnv("DB_SSLMODE", "disable"),
		},
		Server: ServerConfig{
			Host: getEnv("SERVER_HOST", "0.0.0.0"),
			Port: serverPort,
		},
		CORS: CORSConfig{
			AllowedOrigins: allowedOrigins,
		},
		Line: LineConfig{
			AccessToken: getEnv("LINE_CHANNEL_ACCESS_TOKEN", ""),
			URL:         getEnv("LINE_CHANNEL_URL", ""),
			BankInfo:    getEnv("BANK_INFO", ""),
			BankAccount: getEnv("BANK_ACCOUNT", ""),
		},
		RateLimit: RateLimitConfig{
			Enabled:  rateLimitEnabled,
			Requests: rateLimitRequests,
			Window:   rateLimitWindow,
		},
		Logging: LoggingConfig{
			Level:      logLevel,
			Format:     logFormat,
			Output:     logOutput,
			FilePath:   logFilePath,
			RequestLog: requestLogEnabled,
		},
		DefaultTimezone: getEnv("DEFAULT_TIMEZONE", "Asia/Taipei"),
	}, nil
}

// GetDSN returns the PostgreSQL connection string
func (c *Config) GetDSN() string {
	return fmt.Sprintf(
		"host=%s port=%d user=%s password=%s dbname=%s sslmode=%s",
		c.Database.Host,
		c.Database.Port,
		c.Database.User,
		c.Database.Password,
		c.Database.DBName,
		c.Database.SSLMode,
	)
}

// GetServerAddress returns the server address
func (c *Config) GetServerAddress() string {
	return fmt.Sprintf("%s:%d", c.Server.Host, c.Server.Port)
}

// getEnv retrieves an environment variable or returns a default value
func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
