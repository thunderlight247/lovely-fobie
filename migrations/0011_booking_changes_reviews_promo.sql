-- Clients change or add services from a private link until the booking closes,
-- review the visit once it is completed, and promotions are kept on bookings.

-- Private booking link (/my-booking/<token>), what is booked, and the promotion.
ALTER TABLE bookings ADD COLUMN manage_token TEXT;
ALTER TABLE bookings ADD COLUMN services_json TEXT;          -- {"services": [slugs], "style": "…"}
ALTER TABLE bookings ADD COLUMN discount_percent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN promo TEXT;                  -- promo id, see src/lib/promo.ts
ALTER TABLE bookings ADD COLUMN edit_closed_at TEXT;         -- set when changes close (staff or automatically)
CREATE UNIQUE INDEX bookings_manage_token ON bookings(manage_token);

-- Links for bookings that are still open, so the studio can send them.
UPDATE bookings SET manage_token = lower(hex(randomblob(12)))
  WHERE manage_token IS NULL AND status IN ('new', 'confirmed');

-- Every change to a booking made from the client's link, by staff, or automatically.
CREATE TABLE booking_changes (
  id           INTEGER PRIMARY KEY,
  booking_id   INTEGER NOT NULL REFERENCES bookings(id),
  actor        TEXT NOT NULL CHECK (actor IN ('client', 'staff', 'system')),
  staff_id     INTEGER REFERENCES staff(id),
  summary      TEXT NOT NULL,
  before_value TEXT,
  after_value  TEXT,
  created_at   TEXT NOT NULL
);
CREATE INDEX booking_changes_booking ON booking_changes(booking_id, created_at);

-- Reviews left by clients on the website (beside the ones copied from Google).
ALTER TABLE reviews ADD COLUMN source TEXT NOT NULL DEFAULT 'google';  -- 'google' or 'client'
ALTER TABLE reviews ADD COLUMN booking_id INTEGER REFERENCES bookings(id);
CREATE UNIQUE INDEX reviews_booking ON reviews(booking_id) WHERE booking_id IS NOT NULL;
