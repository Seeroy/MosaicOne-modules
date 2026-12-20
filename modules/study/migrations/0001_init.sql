CREATE TABLE subject (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  -- the name as it is compared: lowercase, without punctuation
  key text NOT NULL,
  teacher text NOT NULL DEFAULT '',
  aliases text[] NOT NULL DEFAULT '{}',
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX subject_key_idx ON subject (user_id, key);

-- which subject a package that pushes lessons means by its own key
CREATE TABLE subject_link (
  user_id uuid NOT NULL,
  source text NOT NULL,
  key text NOT NULL,
  subject_id uuid NOT NULL REFERENCES subject (id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, source, key)
);

-- the packages that push lessons
CREATE TABLE source (
  user_id uuid NOT NULL,
  id text NOT NULL,
  label text NOT NULL,
  synced_at timestamptz(3) NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

-- lessons typed by hand or pushed by a package, those of the calendar are read live
CREATE TABLE lesson (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  subject_id uuid NOT NULL REFERENCES subject (id) ON DELETE CASCADE,
  -- 'manual' or the id of the package
  source text NOT NULL,
  date text NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  start_time text,
  end_time text,
  kind text CHECK (kind IN ('lecture', 'practice', 'lab')),
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX lesson_date_idx ON lesson (user_id, date);
CREATE INDEX lesson_subject_idx ON lesson (subject_id);

-- one row per owner: the calendar lessons are read from
CREATE TABLE preference (
  user_id uuid PRIMARY KEY,
  calendar_id uuid
);

CREATE TABLE lab (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  subject_id uuid NOT NULL REFERENCES subject (id) ON DELETE CASCADE,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'in_progress', 'ready', 'submitted', 'rework')),
  -- what the tick in the calendar returns to
  previous_status text,
  due_on text CHECK (due_on ~ '^\d{4}-\d{2}-\d{2}$'),
  note text NOT NULL DEFAULT '',
  submitted_on text,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX lab_user_idx ON lab (user_id, subject_id);

CREATE TABLE homework (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  subject_id uuid NOT NULL REFERENCES subject (id) ON DELETE CASCADE,
  text text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('date', 'next_lesson', 'none')),
  due_on text CHECK (due_on ~ '^\d{4}-\d{2}-\d{2}$'),
  -- the lesson is the first one of the subject after this day, it is never stored itself
  after_on text CHECK (after_on ~ '^\d{4}-\d{2}-\d{2}$'),
  lesson_kind text CHECK (lesson_kind IN ('lecture', 'practice', 'lab')),
  done_at timestamptz(3),
  -- the date it was due when it was done, so a later change of the schedule leaves history alone
  done_due text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK ((mode = 'date') = (due_on IS NOT NULL)),
  CHECK ((mode = 'next_lesson') = (after_on IS NOT NULL))
);

CREATE INDEX homework_user_idx ON homework (user_id, subject_id);

-- the bytes live in the artifact library, here is only where a file belongs
CREATE TABLE attachment (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  subject_id uuid NOT NULL REFERENCES subject (id) ON DELETE CASCADE,
  lab_id uuid REFERENCES lab (id) ON DELETE CASCADE,
  homework_id uuid REFERENCES homework (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('material', 'assignment', 'report')),
  artifact_id uuid NOT NULL,
  name text NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK (lab_id IS NULL OR homework_id IS NULL)
);

CREATE INDEX attachment_user_idx ON attachment (user_id, subject_id);

-- a file on its way from a screen, gone once it is in the library
CREATE TABLE upload (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  subject_id uuid NOT NULL REFERENCES subject (id) ON DELETE CASCADE,
  lab_id uuid REFERENCES lab (id) ON DELETE CASCADE,
  homework_id uuid REFERENCES homework (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('material', 'assignment', 'report')),
  name text NOT NULL,
  mime text NOT NULL,
  bytes integer NOT NULL,
  chunks integer NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE TABLE upload_chunk (
  upload_id uuid NOT NULL REFERENCES upload (id) ON DELETE CASCADE,
  n integer NOT NULL,
  data bytea NOT NULL,
  PRIMARY KEY (upload_id, n)
);
