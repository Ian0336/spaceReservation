package db

import (
	"fmt"
	"log/slog"
	"spaceReservation/internal/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	gormLogger "gorm.io/gorm/logger"
)

// DB wraps the GORM DB connection
type DB struct {
	*gorm.DB
}

// Connect establishes a connection to the PostgreSQL database using GORM
func Connect(dsn string) (*DB, error) {
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: gormLogger.Default.LogMode(gormLogger.Info),
	})
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	// Get underlying SQL DB for connection pool configuration
	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get underlying SQL DB: %w", err)
	}

	// Configure connection pool
	sqlDB.SetMaxOpenConns(25)
	sqlDB.SetMaxIdleConns(5)

	slog.Info("Database connection established successfully")

	return &DB{db}, nil
}

// Close closes the database connection
func (db *DB) Close() error {
	sqlDB, err := db.DB.DB()
	if err != nil {
		return err
	}
	return sqlDB.Close()
}

// InitSchema creates the necessary enum type and runs auto-migration
func (db *DB) InitSchema() error {
	// Create slot_status enum type if it doesn't exist
	// GORM doesn't handle custom enum creation, so we do it manually
	err := db.Exec(`
		DO $$ BEGIN
			CREATE TYPE slot_status AS ENUM ('available','reserved','blocked');
		EXCEPTION
			WHEN duplicate_object THEN null;
		END $$;
	`).Error
	if err != nil {
		return fmt.Errorf("failed to create slot_status enum type: %w", err)
	}

	// Create payment_status enum type if it doesn't exist
	err = db.Exec(`
		DO $$ BEGIN
			CREATE TYPE payment_status AS ENUM ('pending','completed','failed','refunded','n/a');
		EXCEPTION
			WHEN duplicate_object THEN null;
		END $$;
	`).Error
	if err != nil {
		return fmt.Errorf("failed to create payment_status enum type: %w", err)
	}

	// Create reservation_notice_status enum type if it doesn't exist
	err = db.Exec(`
		DO $$ BEGIN
			CREATE TYPE reservation_notice_status AS ENUM ('unsent','processing','sent');
		EXCEPTION
			WHEN duplicate_object THEN null;
		END $$;
	`).Error
	if err != nil {
		return fmt.Errorf("failed to create reservation_notice_status enum type: %w", err)
	}

	// Run auto-migration for all models
	err = db.AutoMigrate(
		&models.Space{},
		&models.User{},
		&models.SpaceAdmin{},
		&models.Reservation{},
		&models.TimeSlot{},
	)
	if err != nil {
		return fmt.Errorf("failed to run auto-migration: %w", err)
	}

	// Create additional indexes that GORM might not handle perfectly
	// Note: Most indexes are already created via GORM tags
	err = db.Exec(`
		CREATE INDEX IF NOT EXISTS idx_spaces_active ON spaces(is_active);
		CREATE INDEX IF NOT EXISTS idx_spaces_timezone ON spaces(timezone);
		CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone) WHERE phone IS NOT NULL;
	`).Error
	if err != nil {
		return fmt.Errorf("failed to create additional indexes: %w", err)
	}

	// Add constraint: if slot status is reserved, reservation_id must be set
	// Note: GORM check constraint might not work perfectly, so we add it manually
	err = db.Exec(`
		DO $$ BEGIN
			IF NOT EXISTS (
				SELECT 1 FROM pg_constraint 
				WHERE conname = 'check_reserved_has_reservation_id'
			) THEN
				ALTER TABLE time_slots 
				ADD CONSTRAINT check_reserved_has_reservation_id 
				CHECK (status != 'reserved' OR reservation_id IS NOT NULL);
			END IF;
		END $$;
	`).Error
	if err != nil {
		return fmt.Errorf("failed to add reservation_id constraint: %w", err)
	}

	slog.Info("Database schema initialized successfully")
	return nil
}
