Space Reservation - Database Schema (allocation model)

This version adopts a unified allocation model using PostgreSQL range types to represent both reservations and blocks as non-overlapping time ranges per space. Time granularity is hourly; overlaps are prevented via a GiST exclusion constraint. Only dates listed in `open_days` are bookable.

Design highlights
- Single table `allocations` for both reservations and blocks
- Exclusion constraint to prevent overlapping active ranges per space
- Hourly granularity enforced ([start, end) UTC, whole hours only)
- Space-level timezone for correct translation between local and UTC
- Open days whitelist per space

PostgreSQL DDL
```sql
-- Extension required for GiST btree support used by exclusion constraints
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Spaces: include IANA timezone for local scheduling (e.g., 'Asia/Taipei')
CREATE TABLE spaces (
  id         BIGSERIAL PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  timezone   TEXT NOT NULL DEFAULT 'Asia/Taipei',
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Allocation kinds and status
CREATE TYPE alloc_kind   AS ENUM ('reservation', 'block');
CREATE TYPE alloc_status AS ENUM ('confirmed', 'cancelled');

-- Unified allocations table using tstzrange [start, end)
CREATE TABLE allocations (
  id            BIGSERIAL PRIMARY KEY,
  space_id      BIGINT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  kind          alloc_kind   NOT NULL,               -- reservation | block
  status        alloc_status,                        -- for reservations only
  timerange     tstzrange    NOT NULL,               -- [start, end) UTC
  active        BOOLEAN GENERATED ALWAYS AS (
    (kind = 'block') OR (kind = 'reservation' AND status = 'confirmed')
  ) STORED,
  ref_code      TEXT UNIQUE,                         -- external reference (optional)
  contact_name  TEXT,
  contact_email TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- No overlaps between ACTIVE allocations for the same space
ALTER TABLE allocations ADD CONSTRAINT ux_no_overlap
  EXCLUDE USING gist (
    space_id  WITH =,
    timerange WITH &&
  ) WHERE (active);

-- Enforce hourly granularity: bounds at :00 and duration is whole hours
ALTER TABLE allocations ADD CONSTRAINT ck_hourly_granularity
  CHECK (
    date_part('minute', lower(timerange)) = 0
    AND date_part('second', lower(timerange)) = 0
    AND date_part('minute', upper(timerange)) = 0
    AND date_part('second', upper(timerange)) = 0
    AND EXTRACT(EPOCH FROM (upper(timerange) - lower(timerange))) % 3600 = 0
  );

-- Open days: only dates listed here are eligible for reservations per space
CREATE TABLE open_days (
  id         BIGSERIAL PRIMARY KEY,
  space_id   BIGINT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  date_ymd   DATE   NOT NULL,
  timezone   TEXT   NOT NULL,
  UNIQUE (space_id, date_ymd)
);

-- Optional indexes
CREATE INDEX idx_alloc_space_from ON allocations (space_id, lower(timerange));
CREATE INDEX idx_open_days_space_date ON open_days (space_id, date_ymd);
```

Application notes and mapping
- Frontend reservations map to `allocations` rows with `kind = 'reservation'`.
  - For a single hour H on local date D in a space's timezone, compute UTC `start` and `end = start + 1 hour`, store as `[start, end)` in `timerange`.
  - Multi-hour contiguous selection should be a single range; non-contiguous selections should create multiple rows.
  - Cancellation should update `status = 'cancelled'` (making `active = false`).
- Blocks map to `allocations` rows with `kind = 'block'` (always active).
- Open days: before inserting a reservation allocation, validate that the local date(s) for the timerange exist in `open_days` for that `space_id`. This requires application-level validation or triggers (cross-table checks are not expressible via CHECK constraints).

Future extensions
- Add triggers to enforce "reservation only on open days" at the database level.
- Add `users` and ownership/audit columns for multi-tenant or auth use cases.
- Add `spaces` metadata (capacity, equipment) as needed.
