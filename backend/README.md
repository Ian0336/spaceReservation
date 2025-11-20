# Space Reservation Backend

A RESTful API backend for the space reservation system, built with Go and PostgreSQL.

## Features

- **Spaces Management**: CRUD operations for managing reservable spaces
- **Users Management**: User directory and profiles
- **Time Slots**: Dense per-hour slot management with status tracking
- **Reservations**: Create, update, and manage multi-hour reservations
- **RESTful API**: Clean HTTP API with JSON responses
- **CORS Support**: Configurable CORS for frontend integration
- **Database Schema**: Automatic schema initialization and migrations

## Tech Stack

- **Language**: Go 1.23
- **Database**: PostgreSQL (with `slot_status` enum type)
- **ORM**: GORM v1.25+ with PostgreSQL driver
- **HTTP Router**: Gorilla Mux
- **CORS**: rs/cors

## Project Structure

```
backend/
├── main.go              # Application entry point
├── config/              # Configuration management
│   └── config.go
├── db/                  # Database connection and GORM setup
│   └── db.go
├── models/              # GORM models and DTOs
│   └── models.go
├── handlers/            # HTTP request handlers
│   ├── spaces.go
│   ├── users.go
│   ├── slots.go
│   ├── reservations.go
│   └── utils.go
├── .env.example         # Environment variables template
├── .gitignore
├── go.mod
└── README.md
```

## Prerequisites

- Go 1.23 or higher
- PostgreSQL 12 or higher
- Environment variables configured (see `.env.example`)

## Installation

1. **Clone the repository**:
   ```bash
   cd backend
   ```

2. **Install dependencies**:
   ```bash
   go mod download
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

4. **Create PostgreSQL database**:
   ```bash
   createdb space_reservation
   ```

5. **Run the application**:
   ```bash
   go run main.go
   ```

The server will automatically initialize the database schema on first run.

## Configuration

Environment variables (`.env`):

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=space_reservation
DB_SSLMODE=disable

# Server
SERVER_PORT=8080
SERVER_HOST=0.0.0.0

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# Default Timezone
DEFAULT_TIMEZONE=Asia/Taipei
```

## API Endpoints

### Health Check

- `GET /health` - Server health status

### Spaces

- `GET /api/spaces` - List all spaces (query: `?active_only=true`)
- `GET /api/spaces/{id}` - Get space by ID
- `POST /api/spaces` - Create new space
- `PUT /api/spaces/{id}` - Update space
- `DELETE /api/spaces/{id}` - Delete space

### Users

- `GET /api/users` - List all users (query: `?email=...&phone=...`)
- `GET /api/users/{id}` - Get user by ID
- `POST /api/users` - Create new user
- `PUT /api/users/{id}` - Update user
- `DELETE /api/users/{id}` - Delete user

### Time Slots

- `GET /api/slots` - List slots (query: `?space_id=...&date_ymd=...&status=...&user_id=...&with_details=true`)
- `GET /api/slots/{id}` - Get slot by ID
- `POST /api/slots/batch` - Create 24 slots for a date
- `PUT /api/slots/{id}` - Update single slot
- `PUT /api/slots/batch` - Batch update multiple slots
- `DELETE /api/slots/{id}` - Delete slot

### Reservations

- `GET /api/reservations` - List reservations (query: `?space_id=...&user_id=...&date_ymd=...`)
- `GET /api/reservations/{ref}` - Get reservation by reference
- `POST /api/reservations` - Create new reservation
- `PUT /api/reservations/{ref}` - Update reservation (notes only)
- `DELETE /api/reservations/{ref}` - Delete/cancel reservation
- `POST /api/reservations/release` - Release specific hours from reservation

## API Examples

### Create a Space

```bash
curl -X POST http://localhost:8080/api/spaces \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Main Hall",
    "timezone": "Asia/Taipei",
    "address": "123 Main St",
    "capacity": 100
  }'
```

### Create User

```bash
curl -X POST http://localhost:8080/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+886912345678"
  }'
```

### Create Slots for a Date

```bash
curl -X POST http://localhost:8080/api/slots/batch \
  -H "Content-Type: application/json" \
  -d '{
    "space_id": 1,
    "date_ymd": "2024-05-21",
    "timezone": "Asia/Taipei",
    "blocked_hours": [0, 1, 2, 3, 22, 23]
  }'
```

### Create Reservation

```bash
curl -X POST http://localhost:8080/api/reservations \
  -H "Content-Type: application/json" \
  -d '{
    "space_id": 1,
    "user_id": 1,
    "date_ymd": "2024-05-21",
    "hours": [9, 10, 11],
    "notes": "Company meeting"
  }'
```

### Get Slots for a Date

```bash
curl "http://localhost:8080/api/slots?space_id=1&date_ymd=2024-05-21&with_details=true"
```

### List Reservations

```bash
curl "http://localhost:8080/api/reservations?space_id=1"
```

## Development

### Run with auto-reload

Install `air` for live reload during development:

```bash
go install github.com/cosmtrek/air@latest
air
```

### Build for production

```bash
cd cmd/
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 \
go build -o ./out/space -trimpath -ldflags "-s -w" .
```

### Run tests

```bash
go test ./...
```

## Database Schema

The application uses a dense time slots model with the following key tables:

- **spaces**: Reservable spaces/venues
- **users**: User directory
- **time_slots**: Per-hour slots with status (available/reserved/blocked)

Each slot is uniquely identified by `(space_id, date_ymd, hour_0_23)`.

See `docs/db.md` for detailed schema documentation.

## Error Handling

All endpoints return consistent error responses:

```json
{
  "error": "Human-readable error message",
  "message": "Technical error details (optional)"
}
```

HTTP status codes follow REST conventions:
- `200 OK` - Success
- `201 Created` - Resource created
- `400 Bad Request` - Invalid input
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource conflict (e.g., slot already reserved)
- `500 Internal Server Error` - Server error

## License

MIT

