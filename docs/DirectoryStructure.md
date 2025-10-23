## Directory Structure

```
spaceReservation/
  backend/
    .env.example          # Environment variables template
    .gitignore
    go.mod                # Go module dependencies
    main.go               # Application entry point
    README.md             # Backend documentation
    config/
      config.go           # Configuration management
    db/
      db.go               # Database connection and schema initialization
    handlers/
      reservations.go     # Reservation endpoints
      slots.go            # Time slot endpoints
      spaces.go           # Space endpoints
      users.go            # User endpoints
      utils.go            # Shared utilities (JSON responses, helpers)
    models/
      models.go           # Data models and DTOs
  frontend/
    next-env.d.ts
    next.config.mjs
    package-lock.json
    package.json
    postcss.config.mjs
    README.md
    tailwind.config.ts
    tsconfig.json
    src/
      app/
        _components/
          DaySelector.tsx
          GlobalSidebar.tsx
          HourSlots.tsx
          Sidebar.tsx
        admin/
          _components/
            AddDateModal.tsx
            AdminHeader.tsx
            LegendList.tsx
            PortalModal.tsx
            SlotGrid.tsx
            SlotModal.tsx
          page.tsx
          types.ts
        favicon.ico
        fonts/
          GeistMonoVF.woff
          GeistVF.woff
        globals.css
        layout.tsx
        page.tsx
        reservations/
          page.tsx
  docs/
    CHANGELOG.md
    db.md
    deprecated_db.md      # Previous database schema versions
    DirectoryStructure.md
    ProjectGoals.md
    TASK.md
```

Notes:
- `backend/` contains the Go REST API server with PostgreSQL integration
  - `handlers/` implements all API endpoints (spaces, users, slots, reservations)
  - `models/` defines database entities and request/response DTOs
  - `db/` handles database connection and automatic schema initialization
  - `config/` manages environment-based configuration
- `frontend/src/app/_components` holds shared UI components
- `frontend/src/app/admin` contains the admin dashboard for dates, blocks, and reservations
- Tailwind CSS tokens live in `globals.css`; config in `tailwind.config.ts`
- Database schema is documented in `docs/db.md` (dense time_slots model)

