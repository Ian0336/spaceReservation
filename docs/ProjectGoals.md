## Project Goals

- Deliver a mobile-first space reservation UI
- Display Mon–Sun day selector and 24 hourly slots per day
- Admin can manage reservable dates, blocked hours, and reservations (create/update/cancel) at hourly granularity
- Persist data in a PostgreSQL database using dense time_slots model (see `docs/db.md`)
- Prevent double booking with database constraints and API validation
- RESTful API backend built with Go and Gorilla Mux
- Keep the UI minimal, accessible, and performant
- CORS-enabled API for seamless frontend-backend integration
- Current phase: Backend API complete with all CRUD endpoints
- Future: Authentication/roles for admin, user sessions, payment integration

