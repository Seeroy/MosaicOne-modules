CREATE TABLE category (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  key text NOT NULL,
  color text NOT NULL,
  position integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, key)
);

CREATE TABLE rule (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  pattern text NOT NULL,
  key text NOT NULL,
  match text NOT NULL CHECK (match IN ('exact', 'contains')),
  category_id uuid NOT NULL REFERENCES category (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, key)
);

-- one day of one device; the total of the system screen may exceed the sum of the listed apps
CREATE TABLE usage_day (
  user_id uuid NOT NULL,
  date text NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  device text NOT NULL,
  total_minutes integer CHECK (total_minutes BETWEEN 1 AND 1440),
  source text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, date, device)
);

CREATE TABLE usage (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  date text NOT NULL,
  device text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('app', 'site')),
  name text NOT NULL,
  key text NOT NULL,
  minutes integer NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
  FOREIGN KEY (user_id, date, device) REFERENCES usage_day (user_id, date, device) ON DELETE CASCADE,
  UNIQUE (user_id, date, device, kind, key)
);

-- category_id null is a limit on all the screen time
CREATE TABLE usage_limit (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  category_id uuid REFERENCES category (id) ON DELETE CASCADE,
  period text NOT NULL CHECK (period IN ('day', 'week')),
  minutes integer NOT NULL CHECK (minutes >= 1),
  channel text NOT NULL CHECK (channel IN ('notify', 'brief')),
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (user_id, category_id, period)
);

-- a limit warns once for a day or a week
CREATE TABLE warning (
  limit_id uuid NOT NULL REFERENCES usage_limit (id) ON DELETE CASCADE,
  period_start text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (limit_id, period_start)
);

CREATE TABLE screenshot (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  status text NOT NULL CHECK (status IN ('queued', 'reading', 'ready', 'failed')),
  device text,
  date text NOT NULL,
  error text,
  reports jsonb,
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
