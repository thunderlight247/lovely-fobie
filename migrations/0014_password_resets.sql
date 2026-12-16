-- Studio Desk "Forgot password?": one-time reset links sent to a staff
-- member's own email. Only a hash of the link's token is stored.
CREATE TABLE password_resets (
  token_hash TEXT    PRIMARY KEY,
  staff_id   INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  expires_at TEXT    NOT NULL,
  used_at    TEXT
);
CREATE INDEX password_resets_staff ON password_resets(staff_id);
