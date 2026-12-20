-- one night per day of waking; times are the wall clock of the owner, asleep_minutes only what was told
CREATE TABLE night (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  date text NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  bed_time text CHECK (bed_time ~ '^\d{2}:\d{2}$'),
  wake_time text CHECK (wake_time ~ '^\d{2}:\d{2}$'),
  asleep_minutes integer CHECK (asleep_minutes BETWEEN 10 AND 1200),
  awake_minutes integer CHECK (awake_minutes BETWEEN 0 AND 1200),
  awakenings integer CHECK (awakenings BETWEEN 0 AND 100),
  deep_minutes integer CHECK (deep_minutes BETWEEN 0 AND 1200),
  rem_minutes integer CHECK (rem_minutes BETWEEN 0 AND 1200),
  light_minutes integer CHECK (light_minutes BETWEEN 0 AND 1200),
  heart_rate_avg integer CHECK (heart_rate_avg BETWEEN 25 AND 220),
  heart_rate_min integer CHECK (heart_rate_min BETWEEN 25 AND 220),
  feeling integer CHECK (feeling BETWEEN 1 AND 5),
  note text NOT NULL DEFAULT '',
  source text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, date),
  CHECK (asleep_minutes IS NOT NULL OR (bed_time IS NOT NULL AND wake_time IS NOT NULL))
);

CREATE TABLE screenshot (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  status text NOT NULL CHECK (status IN ('queued', 'reading', 'ready', 'failed')),
  date text NOT NULL,
  error text,
  nights jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX screenshot_owner ON screenshot (user_id, created_at DESC);

-- the pictures are dropped as soon as they are read
CREATE TABLE screenshot_image (
  screenshot_id uuid NOT NULL REFERENCES screenshot (id) ON DELETE CASCADE,
  position integer NOT NULL,
  mime text NOT NULL,
  data bytea NOT NULL,
  PRIMARY KEY (screenshot_id, position)
);
