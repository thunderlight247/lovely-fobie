-- Thank-you message, postponements, referral stars and the waiting list.

-- Allow the thank-you message kind (SQLite cannot change a CHECK in place).
CREATE TABLE notifications_new (
  id         INTEGER PRIMARY KEY,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  kind       TEXT NOT NULL CHECK (kind IN ('confirmation', 'reminder_day', 'reminder_hour', 'thank_you')),
  channel    TEXT NOT NULL CHECK (channel IN ('sms', 'email')),
  recipient  TEXT,
  status     TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'skipped')),
  detail     TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (booking_id, kind, channel)
);
INSERT INTO notifications_new (id, booking_id, kind, channel, recipient, status, detail, created_at)
  SELECT id, booking_id, kind, channel, recipient, status, detail, created_at FROM notifications;
DROP TABLE notifications;
ALTER TABLE notifications_new RENAME TO notifications;
CREATE INDEX notifications_booking ON notifications(booking_id);

-- Postponed bookings keep their old slot for the record.
ALTER TABLE bookings ADD COLUMN postponed_from TEXT;

-- Who referred this client (their friend's phone earns the star).
ALTER TABLE bookings ADD COLUMN referrer_phone TEXT;
ALTER TABLE bookings ADD COLUMN referrer_name TEXT;

-- Free treatments given for 10 referral stars.
CREATE TABLE referral_rewards (
  id          INTEGER PRIMARY KEY,
  client_key  TEXT NOT NULL,            -- last 9 digits of the referrer's phone
  client_name TEXT NOT NULL,
  stars_used  INTEGER NOT NULL DEFAULT 10,
  note        TEXT,
  redeemed_at TEXT NOT NULL,
  redeemed_by INTEGER REFERENCES staff(id)
);
CREATE INDEX referral_rewards_client ON referral_rewards(client_key);

-- Clients waiting for a free slot (cancellations, no-shows).
CREATE TABLE waitlist (
  id             INTEGER PRIMARY KEY,
  client_name    TEXT NOT NULL,
  phone          TEXT NOT NULL,
  service_slug   TEXT,
  service_name   TEXT NOT NULL,
  preferred_days TEXT,                  -- e.g. "Monday, Saturday" or "Any day"
  preferred_time TEXT,                  -- "Morning", "Afternoon", "Any time"
  notes          TEXT,
  status         TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'notified', 'booked', 'removed')),
  notified_at    TEXT,
  notify_detail  TEXT,
  ip_hash        TEXT,
  created_at     TEXT NOT NULL
);
CREATE INDEX waitlist_status ON waitlist(status, created_at);
