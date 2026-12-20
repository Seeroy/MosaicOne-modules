-- the catalogue records and charts are counted by
CREATE TABLE exercise (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  -- the name as it is compared: lowercase, without punctuation
  key text NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}',
  kind text NOT NULL CHECK (kind IN ('strength', 'run', 'bike', 'swim', 'walk', 'yoga', 'cardio', 'game', 'other')),
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX exercise_key_idx ON exercise (user_id, key);

CREATE TABLE program (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  note text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT false,
  -- the sessions of the programme, each a template of one workout
  days jsonb NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX program_name_idx ON program (user_id, lower(name));
-- the week is planned from one programme at a time
CREATE UNIQUE INDEX program_active_idx ON program (user_id) WHERE active;

CREATE TABLE workout (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  -- the day and the time on the owner's clock, a workout does not move when the zone changes
  date text NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  start_time text CHECK (start_time ~ '^\d{2}:\d{2}$'),
  title text NOT NULL DEFAULT '',
  kind text NOT NULL CHECK (kind IN ('strength', 'run', 'bike', 'swim', 'walk', 'yoga', 'cardio', 'game', 'mixed', 'other')),
  status text NOT NULL CHECK (status IN ('planned', 'done', 'skipped')),
  minutes integer CHECK (minutes BETWEEN 1 AND 1440),
  effort smallint CHECK (effort BETWEEN 1 AND 10),
  avg_hr smallint CHECK (avg_hr BETWEEN 30 AND 250),
  max_hr smallint CHECK (max_hr BETWEEN 30 AND 250),
  note text NOT NULL DEFAULT '',
  program_id uuid REFERENCES program (id) ON DELETE SET NULL,
  program_day text,
  -- 'owner' or the id of the package that added it, with that package's own key
  source text NOT NULL DEFAULT 'owner',
  source_key text,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX workout_date_idx ON workout (user_id, date DESC);
CREATE UNIQUE INDEX workout_source_idx ON workout (user_id, source, source_key) WHERE source_key IS NOT NULL;

-- an exercise done or planned within a workout
CREATE TABLE entry (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  workout_id uuid NOT NULL REFERENCES workout (id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES exercise (id) ON DELETE RESTRICT,
  position integer NOT NULL,
  sets jsonb NOT NULL DEFAULT '[]',
  note text NOT NULL DEFAULT ''
);

CREATE INDEX entry_workout_idx ON entry (workout_id, position);
CREATE INDEX entry_exercise_idx ON entry (user_id, exercise_id);
