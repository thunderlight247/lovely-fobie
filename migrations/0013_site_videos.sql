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
