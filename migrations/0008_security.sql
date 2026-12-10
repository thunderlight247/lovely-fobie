-- Security: two-step sign-in codes and request rate limits.

-- Pending sign-ins waiting for the emailed 6-digit code.
CREATE TABLE login_challenges (
  token_hash TEXT PRIMARY KEY,           -- hash of the short-lived browser cookie
  staff_id   INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  code_hash  TEXT NOT NULL,              -- hash of code + token, never the code itself
  attempts   INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- One row per counted request (sign-ins, checkouts, forms) per visitor.
CREATE TABLE rate_limits (
  key TEXT NOT NULL,
  at  TEXT NOT NULL
);
CREATE INDEX rate_limits_key_at ON rate_limits(key, at);
