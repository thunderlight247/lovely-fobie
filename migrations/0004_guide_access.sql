-- Hair care guides: private reading links the studio sends after an online
-- consultation. Only a hash of each link's token is stored.

CREATE TABLE guide_access (
  id             INTEGER PRIMARY KEY,
  token_hash     TEXT    NOT NULL UNIQUE,
  client_name    TEXT    NOT NULL,
  phone          TEXT,
  booking_id     INTEGER REFERENCES bookings(id),
  created_at     TEXT    NOT NULL,
  created_by     INTEGER REFERENCES staff(id),
  revoked_at     TEXT,
  last_opened_at TEXT,
  open_count     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX guide_access_booking ON guide_access(booking_id);
