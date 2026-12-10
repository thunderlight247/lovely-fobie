-- Website-only booking with a 50% deposit, SMS/email notifications and
-- reminders, and the paid online consultation form.

-- Optional number price per service (GHS); otherwise the price text's first amount.
ALTER TABLE service_settings ADD COLUMN base_price_ghs REAL;

-- Every message sent (or skipped) about a booking. One per kind and channel.
CREATE TABLE notifications (
  id         INTEGER PRIMARY KEY,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  kind       TEXT NOT NULL CHECK (kind IN ('confirmation', 'reminder_day', 'reminder_hour')),
  channel    TEXT NOT NULL CHECK (channel IN ('sms', 'email')),
  recipient  TEXT,
  status     TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'skipped')),
  detail     TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (booking_id, kind, channel)
);
CREATE INDEX notifications_booking ON notifications(booking_id);

-- Guide/consultation links created automatically when the consultation is paid.
ALTER TABLE guide_access ADD COLUMN payment_reference TEXT;

-- The client consultation form, filled after paying for the online consultation.
CREATE TABLE consultation_forms (
  id           INTEGER PRIMARY KEY,
  grant_id     INTEGER NOT NULL UNIQUE REFERENCES guide_access(id),
  booking_id   INTEGER REFERENCES bookings(id),
  answers      TEXT NOT NULL,          -- JSON {question id: answer}
  submitted_at TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
