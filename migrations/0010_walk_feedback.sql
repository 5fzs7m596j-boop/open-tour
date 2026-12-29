-- A fresh nonce per answer makes a retry safe even if the first response was lost.
CREATE TABLE IF NOT EXISTS walk_feedback (
  receipt TEXT PRIMARY KEY,
  tour_id TEXT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  locale TEXT NOT NULL CHECK (locale IN ('es','en','fr','de','it','pt')),
  completion TEXT NOT NULL CHECK (completion IN ('all','some')),
  rating TEXT NOT NULL CHECK (rating IN ('yes','maybe','no')),
  day TEXT NOT NULL DEFAULT (date('now'))
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS feedback_day ON walk_feedback(day);
