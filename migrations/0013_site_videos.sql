-- Videos the owner uploads from the Studio Desk (Videos page).
-- spot says where a video shows on the site:
--   home-feature, home-clip-1..3, how-to-book, service:<slug>  (one video each)
--   gallery                                                    (any number, Our Work page)
--   NULL                                                       (uploaded, not shown yet)
CREATE TABLE IF NOT EXISTS site_videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  r2_key TEXT NOT NULL,
  poster_key TEXT,
  title TEXT,
  spot TEXT,
  category_id INTEGER REFERENCES gallery_categories(id),
  size INTEGER,
  width INTEGER,
  height INTEGER,
  created_at TEXT NOT NULL,
  created_by INTEGER
);
CREATE INDEX IF NOT EXISTS site_videos_spot ON site_videos (spot);

-- Private consultation videos sent to one client: a link that shows the
-- chosen videos until it expires (30 days) or is turned off. Only a hash of
-- the link's token is stored.
CREATE TABLE IF NOT EXISTS video_shares (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash     TEXT    NOT NULL UNIQUE,
  booking_id     INTEGER REFERENCES bookings(id),
  client_name    TEXT    NOT NULL,
  phone          TEXT,
  video_ids      TEXT    NOT NULL,
  created_at     TEXT    NOT NULL,
  created_by     INTEGER REFERENCES staff(id),
  expires_at     TEXT    NOT NULL,
  revoked_at     TEXT,
  last_opened_at TEXT,
  open_count     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS video_shares_booking ON video_shares (booking_id);
