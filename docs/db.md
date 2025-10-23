Space Reservation - Database Schema (dense time_slots model)

This version uses a dense per-hour table to represent availability, reservations, and blocks for each space and local calendar day. Each row is a unique hour within a day per space, with a status enum and optional reservation metadata. This model simplifies query patterns for the admin UI (day grid) and enforces one-row-per-slot via a UNIQUE constraint.

Design highlights
- Single row per space/date/hour (`time_slots`)
- Slot status enum: available | reserved | blocked
- Unique constraint `(space_id, date_ymd, hour_0_23)` prevents duplicates
- Simple updates for reserving, blocking, releasing
- Triggers keep `updated_at` fresh

PostgreSQL DDL
```sql
-- Slot status enumeration
CREATE TYPE slot_status AS ENUM ('available','reserved','blocked');

-- Spaces master
CREATE TABLE spaces (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,                 -- Unique space name
  timezone    TEXT NOT NULL DEFAULT 'Asia/Taipei',  -- IANA timezone identifier
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,        -- Enable/disable space
  address     TEXT,                                 -- Optional
  capacity    INTEGER,                              -- Optional
  meta        JSONB DEFAULT '{}'::jsonb,            -- Optional: equipment, tags
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Users directory
CREATE TABLE users (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,                 -- Login / contact email
  phone       TEXT,                                 -- Optional phone number
  meta        JSONB DEFAULT '{}'::jsonb,            -- Optional profile data
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Dense per-hour time slots
CREATE TABLE time_slots (
  id              BIGSERIAL PRIMARY KEY,
  space_id        BIGINT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
  date_ymd        DATE   NOT NULL,                                  -- Local calendar date
  hour_0_23       SMALLINT NOT NULL CHECK (hour_0_23 BETWEEN 0 AND 23),
  timezone        TEXT NOT NULL DEFAULT 'Asia/Taipei',              -- For display/formatting
  status          slot_status NOT NULL DEFAULT 'available',
  reservation_ref TEXT,                                             -- Reference to group multi-hour bookings
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ux_slot UNIQUE (space_id, date_ymd, hour_0_23)
);

-- Recommended indexes
CREATE INDEX idx_spaces_active          ON spaces(is_active);
CREATE INDEX idx_spaces_timezone        ON spaces(timezone);
CREATE INDEX idx_users_phone            ON users(phone);

CREATE INDEX idx_slots_space_day        ON time_slots(space_id, date_ymd);           -- Fetch a day's grid
CREATE INDEX idx_slots_status_day       ON time_slots(status, space_id, date_ymd);   -- Find available slots
-- Optional: exact slot lookup
-- CREATE INDEX idx_slots_exact ON time_slots(space_id, date_ymd, hour_0_23);

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TRIGGER trg_spaces_touch
BEFORE UPDATE ON spaces
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TRIGGER trg_time_slots_touch
BEFORE UPDATE ON time_slots
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
```

Application notes
- To reserve a single hour, update the row to `status = 'reserved'`, link the `user_id`, optionally set `reservation_ref`, and capture any `notes`.
- For multiple contiguous hours under one reservation, reuse the same `reservation_ref` across the relevant rows while pointing them to the same `user_id`.
- To block a slot, set `status = 'blocked'` and clear any reservation metadata.
- Releasing a slot sets `status = 'available'` and clears reservation metadata fields including `user_id`.
- Populate rows per active space/day/hour using a scheduler or on-demand generation for newly opened days.

Future extensions
- Add `open_days(space_id, date_ymd)` to whitelist reservable dates per space.
- Introduce a separate `reservations` table if you need cross-day reservations or richer lifecycle/audit; keep `reservation_ref` as a foreign key.
