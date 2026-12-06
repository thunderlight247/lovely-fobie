-- Studio Desk, phase 2: prices and stock edited from the dashboard.
-- A row overrides the defaults in src/lib (products.ts, site.ts, price-list.ts);
-- no row means "use the default". Deleting a row restores the default.

CREATE TABLE product_settings (
  slug          TEXT    PRIMARY KEY,
  price_pesewas INTEGER,                 -- NULL: no online price (WhatsApp only)
  in_stock      INTEGER NOT NULL DEFAULT 1,
  description   TEXT,                    -- NULL: default description
  updated_at    TEXT    NOT NULL,
  updated_by    INTEGER REFERENCES staff(id)
);

CREATE TABLE service_settings (
  slug        TEXT    PRIMARY KEY,
  price_guide TEXT,                      -- NULL: default price text
  deposit_ghs INTEGER,                   -- NULL: default deposit
  updated_at  TEXT    NOT NULL,
  updated_by  INTEGER REFERENCES staff(id)
);

CREATE TABLE price_list_settings (
  item_key   TEXT PRIMARY KEY,           -- "<group id>/<item slug>", see price-list.ts
  price      TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by INTEGER REFERENCES staff(id)
);
