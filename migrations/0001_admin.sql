-- Admin dashboard, phase 1: staff logins, booking requests, Paystack payments.
-- Times are stored as UTC ISO-8601 text ("2026-12-05T10:15:00.000Z").

CREATE TABLE staff (
  id            INTEGER PRIMARY KEY,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  name          TEXT    NOT NULL,
  role          TEXT    NOT NULL CHECK (role IN ('owner', 'frontdesk')),
  password_hash TEXT    NOT NULL,
  must_change_password INTEGER NOT NULL DEFAULT 1,
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT    NOT NULL,
  last_login_at TEXT
);

CREATE TABLE sessions (
  token_hash TEXT    PRIMARY KEY,
  staff_id   INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  expires_at TEXT    NOT NULL
);
CREATE INDEX sessions_staff ON sessions(staff_id);

-- Failed sign-ins, for lockout after repeated wrong passwords.
CREATE TABLE login_failures (
  email TEXT NOT NULL COLLATE NOCASE,
  at    TEXT NOT NULL
);
CREATE INDEX login_failures_email_at ON login_failures(email, at);

CREATE TABLE bookings (
  id             INTEGER PRIMARY KEY,
  client_name    TEXT NOT NULL,
  phone          TEXT NOT NULL,
  email          TEXT,
  service_slug   TEXT,
  service_name   TEXT NOT NULL,
  preferred_date TEXT,              -- YYYY-MM-DD as the client asked
  preferred_time TEXT,              -- e.g. "9:00 AM"
  hair_type      TEXT,
  hair_length    TEXT,
  client_notes   TEXT,
  source         TEXT NOT NULL CHECK (source IN ('whatsapp', 'deposit', 'staff')),
  status         TEXT NOT NULL DEFAULT 'new'
                 CHECK (status IN ('new', 'confirmed', 'completed', 'no_show', 'cancelled')),
  staff_notes    TEXT,
  ip_hash        TEXT,              -- for spam limits only; never the raw address
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  updated_by     INTEGER REFERENCES staff(id)
);
CREATE INDEX bookings_status_date ON bookings(status, preferred_date);
CREATE INDEX bookings_created ON bookings(created_at);
CREATE INDEX bookings_ip_created ON bookings(ip_hash, created_at);

CREATE TABLE payments (
  reference      TEXT    PRIMARY KEY,
  kind           TEXT    NOT NULL CHECK (kind IN ('deposit', 'product')),
  booking_id     INTEGER REFERENCES bookings(id),
  item_slug      TEXT,
  item_name      TEXT    NOT NULL,
  quantity       INTEGER NOT NULL DEFAULT 1,
  amount_pesewas INTEGER NOT NULL,  -- what our catalogue expects
  paid_pesewas   INTEGER,           -- what Paystack reports
  currency       TEXT    NOT NULL DEFAULT 'GHS',
  status         TEXT    NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'paid', 'failed', 'abandoned', 'mismatch')),
  customer_name  TEXT,
  phone          TEXT,
  email          TEXT,
  channel        TEXT,              -- card, mobile_money, …
  test_mode      INTEGER NOT NULL DEFAULT 1,
  fulfilled      INTEGER NOT NULL DEFAULT 0,  -- product handed over / delivered
  paid_at        TEXT,
  created_at     TEXT    NOT NULL,
  updated_at     TEXT    NOT NULL
);
CREATE INDEX payments_status_created ON payments(status, created_at);
CREATE INDEX payments_booking ON payments(booking_id);
