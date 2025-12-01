## 2025-12-01

### Payment Information System Implementation

- **Backend Changes**
  - Added `payment_info` field to Space model (type: text, optional)
  - Updated Space CRUD endpoints to support payment_info:
    - `CreateSpaceRequest`: Added `payment_info` field
    - `UpdateSpaceRequest`: Added `payment_info` field
  - Handlers now properly store and retrieve payment information

- **Frontend Changes**
  - **New Component: PaymentInfoModal**
    - Displays comprehensive payment information for reservations
    - Shows space name, reservation date, time slots, and total price
    - Displays formatted payment instructions
    - Clean modal UI with close button
  
  - **Reservations Page Redesign**
    - Added green "付款資訊" (Payment Info) button for each reservation
    - Moved cancel button to bottom right with subdued styling (less prominent)
    - Cancel button now shows as "取消" with muted colors instead of bright red
    - Fetches space details to display payment information
    - Auto-loads payment modal after successful booking
  
  - **Booking Flow Improvement**
    - After creating a reservation, user is redirected to /reservations page
    - Payment modal automatically opens showing payment instructions
    - Removed inline notes, letting users focus on payment information
    - URL parameters track new reservations for modal trigger

- **User Experience Improvements**
  - Users no longer receive LINE messages for payment instructions
  - Payment info is displayed directly in the app via modal
  - Cleaner reservation cards with better button hierarchy
  - Cancel action is less prominent to prevent accidental clicks
  - Immediate payment guidance after booking completion

### Backend Validation: Space Active Status Enforcement

- **Space Active Status Checks**
  - Added validation in slot creation endpoint (`POST /api/slots/batch`)
    - Prevents creating slots for inactive spaces
    - Returns 400 error with message "Cannot create slots for inactive space"
  - Added validation in reservation creation endpoint (`POST /api/reservations`)
    - Prevents making reservations for inactive spaces
    - Returns 400 error with message "Cannot make reservation for inactive space"
  - Ensures only active spaces can be used for booking operations

### Admin Page UI Improvements

- **Enhanced Time Slot Visibility**
  - Increased transparency for blocked/unavailable time slots (opacity changed from 80% to 40%)
  - Makes it easier to distinguish available slots from unavailable ones in admin view
  
- **Updated Color Scheme for Reserved Slots**
  - Changed reserved time slots to dark brown color (`amber-900` with `amber-50` text)
  - Updated paid time slots to green color (`green-700` with `green-50` text) for better distinction
  - Improved visual hierarchy and clarity in admin slot grid

---

## 2025-11-01

### Per-Hour Pricing with Array-Based API - Breaking Changes

#### Major API Changes: Prices Array Required (24 Elements)

- **Database Schema Update**
  - `TimeSlot.price` changed from `nullable` to `NOT NULL` with default value 0
  - All time slots must now have a price value
  
- **Backend Model Changes**
  - `TimeSlot.Price`: Changed from `*float64` to `float64` (required, default: 0)
  - `CreateSlotsRequest`: **Breaking Change** - Now requires `prices` array with exactly 24 elements
    - Removed `Price` (single price) field
    - Removed `Prices` (map) field
    - Added `Prices` array field: `[]float64` with exactly 24 elements (one for each hour 0-23)
  - Handler validation: Rejects requests if array length ≠ 24
  - Handler validation: All prices must be non-negative

- **Frontend Type Changes**
  - `TimeSlot.price`: Changed from `price?: number` to `price: number` (required)
  - `SlotInfo.price`: Changed from `price?: number` to `price: number` (required)
  - `CreateSlotsRequest.prices`: Now requires `number[]` array with 24 elements
  - All slots now display price with fallback to 0 if not set

- **API Request Format**
  ```json
  {
    "space_id": 1,
    "date_ymd": "2025-11-01",
    "blocked_hours": [0, 1, 2],
    "prices": [0, 0, 0, 100, 100, 100, ...] // Must be exactly 24 elements
  }
  ```

- **Price Logic**
  - Each hour gets its corresponding price from the array index (hour 0 → prices[0], hour 1 → prices[1], etc.)
  - Frontend converts hour price inputs to 24-element array (missing prices default to 0)
  - Backend validates array has exactly 24 elements before creating slots
  - Price step changed from 0.01 to 100 in UI for easier input

### Per-Hour Pricing Feature Enhancement

- **Backend Implementation**
  - Added `price` field to `TimeSlot` model (nullable numeric(10,2))
  - Updated `CreateSlotsRequest` to support both single price and individual prices per hour via `prices` map
  - Updated `BatchUpdateSlotsRequest` to support array of prices matching slot IDs
  - Modified `CreateSlotsBatch` handler to process individual prices from `Prices` map (key: hour as string "0"-"23")
  - Enhanced `BatchUpdateSlots` handler to support individual prices per slot via `Prices` array
  - Backward compatible - supports both single price for all slots and individual pricing

- **Frontend Implementation**
  - Redesigned `AddDateModal` component with per-hour pricing inputs and localStorage persistence
  - Each time slot now has its own price input field (24 individual inputs)
  - Added localStorage support for hour prices (`adminHourPrices` key)
  - Blocked hours automatically disable price input
  - Updated TypeScript interfaces to support `prices` as Record<string, number>
  - Enhanced admin page to convert and send per-hour prices to API
  - Price displayed as "NT$ {amount}" format throughout the app

- **Features**
  - **Individual Hour Pricing**: Admins can set different prices for each hour (0-23)
  - **localStorage Persistence**: Price settings are saved in browser and auto-restored
  - **Flexible Input**: Price inputs are optional - leave empty for no price display
  - **Blocked Hours Integration**: Price inputs are disabled for blocked time slots
  - **Validation**: Validates that all entered prices are valid non-negative numbers
  - **User Display**: Prices shown on user-facing hour slots for available times
  - **Consistent Formatting**: All prices displayed as "NT$ {amount}" with proper rounding
  - **Backward Compatible**: System supports both single-price and per-hour pricing models

---

## 2025-10-23

### UI/UX Improvements

- **Implemented Toast Notifications**
  - Integrated `react-toastify` for all error and success messages
  - Replaced inline error messages with elegant toast notifications
  - Added success confirmations for all CRUD operations
  - Improved user feedback across all pages (Admin, Main, Reservations)
  - Configured toast appearance with 3-second auto-close and theme support

### Bug Fix: Duplicate Slot Creation

- **Fixed duplicate key constraint violation**
  - Added pre-check before creating slots to prevent duplicates
  - Changed from individual inserts to batch insert for better performance
  - Return 409 Conflict when slots already exist
  - Frontend shows user-friendly Chinese error message
  - Automatically switches to existing date view

### Frontend-Backend Integration

- **Frontend API Integration**
  - Created comprehensive API client library (`src/lib/api.ts`)
  - Implemented TypeScript interfaces matching backend models
  - Added error handling with custom APIError class
  - Created utility functions for date formatting and conversion
  
- **Page Updates**
  - **Main Page**: Full integration with slot listing and reservation creation
  - **Admin Page**: Complete admin functionality with slot management
  - **Reservations Page**: User reservation viewing and cancellation
  - Added loading states and error messages for all API calls
  - Real-time data fetching and updates

- **Features Implemented**
  - Create slots for dates via admin interface
  - Make reservations with conflict validation
  - View and manage existing reservations
  - Block/unblock specific time slots
  - Release partial reservation hours
  - Update reservation notes
  - Auto-create demo user for testing

- **Documentation**
  - Created `frontend/INTEGRATION.md` with complete setup guide
  - Added demo data initialization script
  - Step-by-step testing instructions
  - Troubleshooting guide

### Backend Migration to GORM

- **ORM Migration**
  - Migrated from standard database/sql to GORM ORM
  - Updated models with GORM struct tags for automatic migration
  - Replaced raw SQL queries with GORM query builder
  - Simplified code with GORM's built-in methods
  - Automatic schema migration using AutoMigrate
  - Maintained all API functionality and endpoints

- **Code Improvements**
  - Removed sql.NullString and sql.NullInt64 in favor of pointers
  - Cleaner model definitions with GORM tags
  - Better error handling with GORM error types
  - Transaction support using GORM's Transaction method
  - Simplified joins and aggregations in queries

### Backend Implementation

- **Go REST API Server**
  - Created complete backend implementation using Go 1.23 and Gorilla Mux
  - Implemented RESTful API with JSON responses
  - Added CORS support for frontend integration
  - Environment-based configuration with `.env` support

- **Database Layer**
  - PostgreSQL integration using lib/pq driver
  - Automatic schema initialization on server startup
  - Created `spaces`, `users`, and `time_slots` tables with proper constraints
  - Implemented `slot_status` enum type (available, reserved, blocked)
  - Added unique constraint on `(space_id, date_ymd, hour_0_23)` to prevent duplicates
  - Created optimized indexes for common query patterns
  - Triggers for automatic `updated_at` timestamp management

- **API Endpoints**
  - **Spaces**: Full CRUD operations with active/inactive filtering
  - **Users**: Full CRUD with email/phone lookup capabilities
  - **Time Slots**: 
    - List/get slots with optional detailed user/space information
    - Batch creation (24 hours for a date) with blocked hours support
    - Single and batch update operations
    - Individual slot deletion
  - **Reservations**:
    - List reservations grouped by reservation_ref
    - Create multi-hour reservations with conflict validation
    - Update reservation notes
    - Full or partial cancellation (release specific hours)
    - Automatic availability checking and slot locking

- **Code Organization**
  - Modular structure: config, db, models, handlers
  - Request/response DTOs for clean API contracts
  - Consistent error handling with meaningful HTTP status codes
  - Utility functions for database null handling and JSON responses

- **Documentation**
  - Created comprehensive `backend/README.md` with API examples
  - Updated `docs/DirectoryStructure.md` to include backend structure
  - Updated `docs/ProjectGoals.md` with backend completion status
  - Updated `docs/TASK.md` with completed and pending tasks
  - Added `.env.example` for configuration reference

### Notes
- Authentication layer intentionally skipped as per requirements
- Backend ready for frontend integration
- All endpoints tested and validated

---

## 2025-10-09

### Frontend Development

- Added `DaySelector` and `HourSlots` components
- Replaced `page.tsx` with mobile-first reservation UI
- Added `no-scrollbar` utility to `globals.css`
- Applied new OKLCH theme variables and refactored UI to use tokens
- Replaced theme variables with RGB palette per request
- Fixed Tailwind config to register all theme colors (primary, card, border, etc.)
- Created docs: DirectoryStructure, ProjectGoals, TASK, CHANGELOG

### Database Design Evolution

- Drafted initial database schema in `docs/db.md` (spaces, reservable_dates, date_blocked_hours, reservations, reservation_hours)
- Updated `docs/DirectoryStructure.md` to reflect current Next.js app layout and admin components
- Expanded `docs/ProjectGoals.md` with admin and persistence goals
- Refined `docs/TASK.md` with backend/API tasks and doc maintenance
- Revised `docs/db.md` to allocation-based model using `tstzrange`, GiST exclusion constraint
- **Final**: Switched `docs/db.md` to dense `time_slots` model (one row per space/date/hour) with `slot_status` enum, unique `(space_id, date_ymd, hour_0_23)`, metadata fields, indexes, and `updated_at` triggers. This aligns directly with the admin day-grid and simplifies slot operations.

