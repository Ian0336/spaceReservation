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
  - [ ] Protected admin endpoints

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

- [ ] Line Message API Integration
  - [ ] Integrate LINE Notify or push API for reservation confirmations/cancellations
  - [ ] Allow admin to configure LINE integration for each space

- [ ] Backend: Spaces
  - [ ] Add size, description, and equipment fields to spaces table/model
  - [ ] Expose these in spaces API endpoints
  - [ ] Show on main page and admin interface

- [ ] Main Webpage Improvements
  - [ ] Only display reservation slots from today onward
  - [ ] Hide expired dates from main calendar view
  - [ ] "My reservations" should not display expired reservations by default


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

