package workers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"sort"
	"spaceReservation/internal/config"
	"spaceReservation/internal/models"
	"strings"
	"time"

	"github.com/lib/pq"
	"gorm.io/gorm"
)

// MessageWorker handles LINE messaging operations
type MessageWorker struct {
	Config *config.Config
	DB     *gorm.DB
}

// NewMessageWorker creates a new message worker
func NewMessageWorker(cfg *config.Config, db *gorm.DB) *MessageWorker {
	return &MessageWorker{Config: cfg, DB: db}
}

// Run runs the message worker and listens for PostgreSQL NOTIFY
func (w *MessageWorker) Run() error {
	// Get underlying *sql.DB from GORM
	_, err := w.DB.DB()
	if err != nil {
		return fmt.Errorf("failed to get underlying SQL DB: %w", err)
	}

	// Get DSN from config for LISTEN connection
	dsn := w.Config.GetDSN()

	// Create a new connection for LISTEN (cannot use connection pool)
	reportProblem := func(ev pq.ListenerEventType, err error) {
		if err != nil {
			slog.Error("PostgreSQL listener error", "error", err)
		}
	}

	listener := pq.NewListener(dsn, 10*time.Second, time.Minute, reportProblem)
	defer listener.Close()

	// Listen for notifications
	err = listener.Listen("reservation_created")
	if err != nil {
		return fmt.Errorf("failed to listen to channel: %w", err)
	}

	slog.Info("Message worker started, listening for 'reservation_created' notifications")

	// Start periodic polling goroutine (every 30 seconds)
	go w.pollUnsentReservations()

	// Process notifications
	for {
		notification := <-listener.Notify
		if notification == nil {
			continue
		}

		// Parse payload
		var payload models.NotificationPayload
		if err := json.Unmarshal([]byte(notification.Extra), &payload); err != nil {
			slog.Error("Failed to parse notification payload", "error", err)
			continue
		}

		// Process notification in a goroutine
		go w.handleReservationCreated(payload.ReservationID)
	}
}

// pollUnsentReservations periodically checks for unsent reservations
func (w *MessageWorker) pollUnsentReservations() {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	slog.Info("Started periodic polling for unsent reservations", "interval_seconds", 30)

	for range ticker.C {
		var ids []int64
		if err := w.DB.Raw(`
			SELECT id
			FROM reservations
			WHERE notice_status = ?
			ORDER BY id
			LIMIT 50
		`, models.ReservationNoticeStatusUnsent).Scan(&ids).Error; err != nil {
			slog.Error("Poll query failed", "error", err)
			continue
		}

		if len(ids) == 0 {
			continue
		}

		slog.Info("Found unsent reservations", "count", len(ids))
		for _, id := range ids {
			go w.handleReservationCreated(id)
		}
	}
}

// handleReservationCreated processes a reservation created notification
func (w *MessageWorker) handleReservationCreated(reservationID int64) {
	var claimedID int64
	if err := w.DB.Transaction(func(tx *gorm.DB) error {
		return tx.Raw(`
			UPDATE reservations
			SET notice_status = ?, updated_at = now()
			WHERE id = ? AND notice_status = ?
			RETURNING id
		`, models.ReservationNoticeStatusProcessing, reservationID, models.ReservationNoticeStatusUnsent).Scan(&claimedID).Error
	}); err != nil {
		slog.Error("Failed to claim reservation", "reservation_id", reservationID, "error", err)
		return
	}

	if claimedID == 0 {
		return
	}

	var reservation models.Reservation
	if err := w.DB.First(&reservation, claimedID).Error; err != nil {
		slog.Error("Failed to fetch reservation", "reservation_id", claimedID, "error", err)
		if resetErr := w.DB.Exec(`
			UPDATE reservations
			SET notice_status = ?, updated_at = now()
			WHERE id = ? AND notice_status = ?
		`, models.ReservationNoticeStatusUnsent, claimedID, models.ReservationNoticeStatusProcessing).Error; resetErr != nil {
			slog.Error("Failed to rollback reservation", "reservation_id", claimedID, "error", resetErr)
		}
		return
	}

	if err := w.RemindPayment(reservation.UserID, reservation, reservation.TotalPrice); err != nil {
		slog.Error("Failed to send LINE message", "reservation_id", claimedID, "error", err)
		if resetErr := w.DB.Exec(`
			UPDATE reservations
			SET notice_status = ?, updated_at = now()
			WHERE id = ? AND notice_status = ?
		`, models.ReservationNoticeStatusUnsent, claimedID, models.ReservationNoticeStatusProcessing).Error; resetErr != nil {
			slog.Error("Failed to rollback reservation", "reservation_id", claimedID, "error", resetErr)
		}
		return
	}

	if err := w.DB.Exec(`
		UPDATE reservations
		SET notice_status = ?, updated_at = now()
		WHERE id = ? AND notice_status = ?
	`, models.ReservationNoticeStatusSent, claimedID, models.ReservationNoticeStatusProcessing).Error; err != nil {
		slog.Error("Failed to finalize reservation", "reservation_id", claimedID, "error", err)
		return
	}

	slog.Info("Successfully sent LINE message and updated reservation", "reservation_id", claimedID)
}

// RemindPayment sends a payment reminder message to a user via LINE
func (h *MessageWorker) RemindPayment(userID string, reservation models.Reservation, totalPrice float64) error {
	// get time slot details
	var timeSlots []models.TimeSlot
	if err := h.DB.Where("reservation_id = ?", reservation.ID).Find(&timeSlots).Error; err != nil {
		return fmt.Errorf("failed to get time slot details: %w", err)
	}
	// get space details
	var space models.Space
	if err := h.DB.Where("id = ?", reservation.SpaceID).First(&space).Error; err != nil {
		return fmt.Errorf("failed to get space details: %w", err)
	}

	totalPriceInt := int(totalPrice)

	// Build reservation date and time slot string
	var dateYMD string
	var hours []int
	if len(timeSlots) > 0 {
		dateYMD = strings.Split(timeSlots[0].DateYMD, "T")[0]
	}
	for _, slot := range timeSlots {
		hours = append(hours, slot.Hour0_23)
	}
	// Format hours as a sortable, readable sequence
	sort.Ints(hours)
	var hourStrs []string
	for _, hr := range hours {
		hourStrs = append(hourStrs, fmt.Sprintf("%02d:00", hr))
	}
	timeRange := strings.Join(hourStrs, "、")
	message := fmt.Sprintf(
		"您好，您的預約尚未付款，請盡快付款。\n\n空間：%s\n日期：%s\n時段：%s\n總金額：NT$ %d",
		space.Name, dateYMD, timeRange, totalPriceInt,
	)

	// Add bank account info if configured
	if h.Config.Line.BankAccount != "" {
		message += fmt.Sprintf("\n\n請匯款到以下帳號：\n%s", h.Config.Line.BankAccount)
	}

	return h.sendLineMessage(userID, message)
}

// sendLineMessage sends a message to a LINE user
func (h *MessageWorker) sendLineMessage(userID string, message string) error {
	if h.Config.Line.AccessToken == "" {
		return fmt.Errorf("LINE_CHANNEL_ACCESS_TOKEN is not set")
	}

	if h.Config.Line.URL == "" {
		return fmt.Errorf("LINE_CHANNEL_URL is not set")
	}

	payload := map[string]interface{}{
		"to": userID,
		"messages": []map[string]interface{}{
			{
				"type": "text",
				"text": message,
			},
		},
	}

	payloadBytes, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("failed to marshal payload: %w", err)
	}

	req, err := http.NewRequest("POST", h.Config.Line.URL, bytes.NewBuffer(payloadBytes))
	if err != nil {
		return fmt.Errorf("failed to create http request: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+h.Config.Line.AccessToken)

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send request to LINE API: %w", err)
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != http.StatusOK {
		slog.Error("LINE API error",
			"status", resp.StatusCode,
			"user_id", userID,
			"body", string(body),
		)
		return fmt.Errorf("LINE API returned non-200 status: %d, body: %s, access token: %s", resp.StatusCode, string(body), h.Config.Line.AccessToken)
	}

	slog.Info("Successfully sent LINE message", "user_id", userID)
	return nil
}
