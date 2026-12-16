-- Photos the owner adds from the Studio Desk beyond the fixed photo spots:
-- the work gallery (sorted into categories) and extra photos per product.

CREATE TABLE gallery_categories (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  sort       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE library_photos (
  id          INTEGER PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('gallery', 'product')),
  product     TEXT,                                          -- product slug (kind = 'product')
  category_id INTEGER REFERENCES gallery_categories(id),     -- kind = 'gallery'; NULL = no category
  r2_key      TEXT NOT NULL,
  alt         TEXT,
  width       INTEGER,
  height      INTEGER,
  created_at  TEXT NOT NULL,
  created_by  INTEGER REFERENCES staff(id)
);
CREATE INDEX library_photos_kind ON library_photos(kind, product, created_at);

-- Starting categories (the owner can rename or delete them).
INSERT INTO gallery_categories (name, sort, created_at) VALUES
  ('Hair', 1, datetime('now')),
  ('Makeup', 2, datetime('now')),
  ('Bridal', 3, datetime('now'));
