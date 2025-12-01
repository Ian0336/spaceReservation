## Tasks

### Completed

- [x] Backend/database
  - [x] Choose PostgreSQL with dense time_slots model
  - [x] Implement automatic schema initialization on server startup
  - [x] Create tables per `docs/db.md` (spaces, users, time_slots)
  - [x] Add unique constraint `(space_id, date_ymd, hour_0_23)` to prevent duplicates
  - [x] Create indexes for query optimization
  - [x] Add triggers for `updated_at` auto-update

- [x] API layer (Go + Gorilla Mux)
  - [x] Spaces CRUD endpoints with filtering and validation
  - [x] Users CRUD endpoints with email/phone lookup
  - [x] Time Slots endpoints with batch creation and updates
  - [x] Reservations endpoints with conflict validation
  - [x] Health check endpoint
  - [x] CORS configuration for frontend integration
  - [x] Error handling with consistent JSON responses
  - [x] Release slots functionality for partial reservation cancellation

### In Progress

- [x] Frontend/admin integration
  - [x] Replace mock state in `admin/page.tsx` with API calls
  - [x] Wire AddDateModal to `POST /api/slots/batch`
  - [x] Wire SlotGrid to `GET /api/slots?space_id=...&date_ymd=...`
  - [x] Wire SlotModal reservation actions to reservations endpoints
  - [x] Update main page to fetch available slots from API
  - [x] Connect reservations page to `GET /api/reservations?user_id=...`

### Pending

- [ ] Testing
  - [ ] Unit tests for handlers
  - [ ] Integration tests for API endpoints
  - [ ] Frontend E2E tests


- [x] Liff Integration

- [x] Authentication & Authorization
  - [x] Login with Liff
  - [x] User authentication (session-based access token by backend)
  - [x] Role-based access control (admin vs regular user)
  - [x] Protected admin endpoints

- [x] add new slot payment status "pending" | "completed" | "failed" | "refunded" | "n/a"
- [x] let user to type their info in the slot modal

- [ ] backend space add forbidden users and host users

- [x] Frontend: allow per-slot pricing
  - [x] Add price field to each slot in database/model (required, NOT NULL, default: 0)
  - [x] Update slot admin page to display and allow editing slot price
  - [x] Update slot batch creation modal to accept price input with per-hour pricing
  - [x] Show pricing on user-facing calendar/grid
  - [x] Implement localStorage persistence for hour prices
  - [x] Support individual pricing for each hour (0-23)
  - [x] Add backend support for price arrays in batch updates
  - [x] Enforce 24-element price array validation in backend
  - [x] Frontend converts hour prices to 24-element array with 0 defaults

- [x] Line Message API Integration
  - [x] Integrate LINE Notify or push API for reservation confirmations/cancellations


- [x] backend: Redesign reservation DB schema
  - [x] Add a Reservation struct/table to only store the reservation/order info (not slot ids)
    - [x] 
      ```go
      // Reservation: stores only reservation/order data, not slot ids
      type Reservation struct {
        ID             int64             `gorm:"primaryKey;autoIncrement"`
        SpaceID        int64             `gorm:"not null;index"`
        UserID         string            `gorm:"type:varchar(64);not null;index"`
        Status         ReservationStatus `gorm:"type:reservation_status;not null;default:pending;index"`
        PaymentStatus  PaymentStatus     `gorm:"type:payment_status;not null;default:pending;index"`
        Notes          *string
        CreatedAt      time.Time
        UpdatedAt      time.Time

        // HasMany (TimeSlot holds ReservationID fk; still queried by GORM)
        TimeSlots []TimeSlot `gorm:"foreignKey:ReservationID" json:"-"`
      }
      func (Reservation) TableName() string { return "reservations" }
      ```
  - [x] Update TimeSlot struct/table to add ReservationID — marks which reservation occupies a slot
    - [x] 
      ```go
      type TimeSlot struct {
        ID        int64      `gorm:"primaryKey;autoIncrement"`
        SpaceID   int64      `gorm:"not null;index:idx_slots_space_day,priority:1;uniqueIndex:ux_slot,priority:1"`
        DateYMD   string     `gorm:"type:date;not null;index:idx_slots_space_day,priority:2;uniqueIndex:ux_slot,priority:2"`
        Hour0_23  int        `gorm:"type:smallint;not null;check:hour_0_23 >= 0 AND hour_0_23 <= 23;uniqueIndex:ux_slot,priority:3"`
        Timezone  string     `gorm:"not null;default:Asia/Taipei"`
        Status    SlotStatus `gorm:"type:slot_status;not null;default:available;index:idx_slots_status_day,priority:1"`
        Price     float64    `gorm:"type:numeric(10,2);not null;default:0"`
        Notes     *string
        CreatedAt time.Time
        UpdatedAt time.Time
        // New: which reservation is occupying this slot; only set if reserved
        ReservationID *int64 `gorm:"index" json:"reservation_id,omitempty"`

        Space       *Space       `gorm:"foreignKey:SpaceID;constraint:OnDelete:CASCADE" json:"-"`
        Reservation *Reservation `gorm:"foreignKey:ReservationID;constraint:OnDelete:SET NULL" json:"-"`
      }
      func (TimeSlot) TableName() string { return "time_slots" }
      ```
  - [x] need to add a contraint that if slot's status is reserved, then the reservation_id must be set.
  - [x] Change reservation deletion logic so:
    - [x] Users can only delete/cancel their own reservations, and only if not yet paid (PaymentStatus = pending)
    - [x] admin can not update reservation slots. just can delete reservation while wanna change the reservation slots.



- [x] Main Webpage Improvements
  - [x] Only display reservation slots from today onward
  - [x] Hide expired dates from main calendar view

- [x] Backend: Spaces
  - [x] Add size, description, and equipment fields to spaces table/model
  - [x] Expose these in spaces API endpoints
  - [x] Show on main page and admin interface

- [x] Backend: add a rate limit for the api endpoints

- [x] backend: use slog for logging

- [ ] Deployment
  - [ ] Dockerize backend and frontend
  - [ ] CI/CD pipeline setup
  - [ ] Production database setup
  - [ ] Environment-specific configurations

- [ ] Documentation
  - [x] Keep `DirectoryStructure.md` updated
  - [x] Keep `ProjectGoals.md` updated
  - [x] Keep `TASK.md` updated
  - [x] Keep `CHANGELOG.md` updated
  - [ ] API documentation (Swagger/OpenAPI)
  - [ ] Deployment guide





### Modify

- [x] 客人可以不要看到不開的時段嗎 -> 改為未開放
- [x] My Reservations page 把英文都換成中文
- [x] 編輯個人資料時，編輯按鈕提示 "請先填寫個人資料"
- [x] 編輯個人資料結束時會有可能看不到toast通知因為focus 在input上可能會移到下面 而toast通知在上面 所以看不到
- [x] 不用顯示時區並且順序是 由上到下 敘述（明顯一點） 空間大小 設備 地址
改名字 -> DOYoga

- [x] space list 頁面 空間大小改成string 直接塞 16平 （可容納...)
- [x] 管理員頁面未開放的時間 透明度調大一點
- [x] 管理員頁面已預約的時間 改顏色 改成深棕色
- [x] space is_active 要把關一下 像是make reservation或者是新增slots

 - [x] user space 最下面全部改中文 

- [x] 不要傳line message 改成直接在預約資訊那邊popup modal 給看資訊
  - [x] 所以每個space 都要有一個 payment info 的string 放在space model 裡面
  - [x] user reservation取消預約不要紅紅的 不明顯一點 放到右下角
  - [x] user reservation正下方新增付款資訊（綠色的 點下去彈出popup modal 給看payment info
  - [x] user 按下確認預約的時候 請前往user reservation page 彈出reservation info popup modal 給看資訊

