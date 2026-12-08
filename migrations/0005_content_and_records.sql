-- Studio Desk, phase 5: edit everything on the site, and keep better records.

-- Products: full editing, new products, hiding.
ALTER TABLE product_settings ADD COLUMN name TEXT;
ALTER TABLE product_settings ADD COLUMN featured INTEGER;            -- NULL: default
ALTER TABLE product_settings ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
ALTER TABLE product_settings ADD COLUMN is_custom INTEGER NOT NULL DEFAULT 0;  -- added from the dashboard
ALTER TABLE product_settings ADD COLUMN created_at TEXT;

-- Services: full editing, new services, hiding.
ALTER TABLE service_settings ADD COLUMN name TEXT;
ALTER TABLE service_settings ADD COLUMN short_note TEXT;
ALTER TABLE service_settings ADD COLUMN description TEXT;
ALTER TABLE service_settings ADD COLUMN duration TEXT;
ALTER TABLE service_settings ADD COLUMN benefits TEXT;               -- JSON array
ALTER TABLE service_settings ADD COLUMN steps TEXT;                  -- JSON array
ALTER TABLE service_settings ADD COLUMN suitable_for TEXT;
ALTER TABLE service_settings ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
ALTER TABLE service_settings ADD COLUMN is_custom INTEGER NOT NULL DEFAULT 0;
ALTER TABLE service_settings ADD COLUMN category TEXT;
ALTER TABLE service_settings ADD COLUMN created_at TEXT;

-- Site-wide content: announcement, hours, policies, contact details, guides text.
CREATE TABLE site_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,                -- JSON
  updated_at TEXT NOT NULL,
  updated_by INTEGER REFERENCES staff(id)
);

-- Money received in the studio (cash, MoMo, card), alongside online deposits.
CREATE TABLE studio_payments (
  id             INTEGER PRIMARY KEY,
  booking_id     INTEGER REFERENCES bookings(id),
  client_name    TEXT NOT NULL,
  phone          TEXT,
  amount_pesewas INTEGER NOT NULL CHECK (amount_pesewas > 0),
  method         TEXT NOT NULL CHECK (method IN ('cash', 'momo', 'card', 'other')),
  note           TEXT,
  received_at    TEXT NOT NULL,
  recorded_by    INTEGER REFERENCES staff(id),
  created_at     TEXT NOT NULL
);
CREATE INDEX studio_payments_booking ON studio_payments(booking_id);
CREATE INDEX studio_payments_received ON studio_payments(received_at);

-- Who did what, when.
CREATE TABLE activity_log (
  id          INTEGER PRIMARY KEY,
  staff_id    INTEGER REFERENCES staff(id),
  area        TEXT NOT NULL,                -- booking, payment, product, service, price, photo, content, guide, team
  summary     TEXT NOT NULL,
  target_href TEXT,                         -- dashboard link to the thing changed
  created_at  TEXT NOT NULL
);
CREATE INDEX activity_log_created ON activity_log(created_at);

-- Faster client lookups by phone.
CREATE INDEX bookings_phone ON bookings(phone);
