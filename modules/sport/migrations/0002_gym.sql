-- the gym: memberships, their freezes, visits and what was told about them

-- days are the owner's calendar days as text, a membership does not move when the zone changes
CREATE TABLE membership (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  club text NOT NULL CHECK (char_length(club) BETWEEN 1 AND 80),
  kind text NOT NULL CHECK (kind IN ('visits', 'unlimited')),
  visits_total integer CHECK (visits_total BETWEEN 1 AND 1000),
  -- visits spent before the hub started counting
  used_before integer NOT NULL DEFAULT 0 CHECK (used_before >= 0),
  starts_on text NOT NULL CHECK (starts_on ~ '^\d{4}-\d{2}-\d{2}$'),
  -- the last day of the term as bought, freezes push it further
  ends_on text CHECK (ends_on ~ '^\d{4}-\d{2}-\d{2}$'),
  note text NOT NULL DEFAULT '',
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK ((kind = 'visits') = (visits_total IS NOT NULL)),
  CHECK (kind = 'visits' OR ends_on IS NOT NULL),
  CHECK (ends_on IS NULL OR ends_on >= starts_on)
);

CREATE INDEX membership_user_idx ON membership (user_id, starts_on);

CREATE TABLE membership_freeze (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  membership_id uuid NOT NULL REFERENCES membership (id) ON DELETE CASCADE,
  from_day text NOT NULL CHECK (from_day ~ '^\d{4}-\d{2}-\d{2}$'),
  -- the last frozen day, null until the owner unfreezes
  until_day text CHECK (until_day ~ '^\d{4}-\d{2}-\d{2}$'),
  CHECK (until_day IS NULL OR until_day >= from_day)
);

CREATE INDEX freeze_membership_idx ON membership_freeze (user_id, membership_id);

CREATE TABLE visit (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  day text NOT NULL CHECK (day ~ '^\d{4}-\d{2}-\d{2}$'),
  -- which visit of the day, so that a doubled tap cannot charge twice
  ordinal smallint NOT NULL CHECK (ordinal >= 1),
  start_time text CHECK (start_time ~ '^\d{2}:\d{2}$'),
  -- the membership the visit was charged to, null when none covered it
  membership_id uuid REFERENCES membership (id) ON DELETE SET NULL,
  workout_id uuid REFERENCES workout (id) ON DELETE SET NULL,
  -- the workout was written together with the visit and leaves with it
  owns_workout boolean NOT NULL DEFAULT false,
  note text NOT NULL DEFAULT '',
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX visit_day_idx ON visit (user_id, day, ordinal);
CREATE UNIQUE INDEX visit_workout_idx ON visit (user_id, workout_id) WHERE workout_id IS NOT NULL;
CREATE INDEX visit_membership_idx ON visit (user_id, membership_id);

-- what the owner has been, or will be, told about a membership
CREATE TABLE notice (
  user_id uuid NOT NULL,
  membership_id uuid NOT NULL REFERENCES membership (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('end', 'left')),
  -- what the notice is about, a new value replaces the notice
  key text NOT NULL,
  at text NOT NULL,
  -- the reminder in the reminders module, null while there is none
  reminder_id uuid,
  sent boolean NOT NULL DEFAULT false,
  PRIMARY KEY (membership_id, kind)
);
