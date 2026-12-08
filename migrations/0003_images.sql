-- Studio Desk, phase 3: photos replaced from the dashboard.
-- `slot` names a place on the site (see src/lib/image-slots.ts); the photo
-- itself lives in R2 under `r2_key`. No row means the original photo.

CREATE TABLE image_settings (
  slot       TEXT PRIMARY KEY,
  r2_key     TEXT NOT NULL,
  alt        TEXT,
  width      INTEGER,
  height     INTEGER,
  updated_at TEXT NOT NULL,
  updated_by INTEGER REFERENCES staff(id)
);
