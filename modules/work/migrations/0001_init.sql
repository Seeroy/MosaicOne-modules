CREATE TABLE project (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX project_user_id_name_key ON project (user_id, lower(name));

CREATE TABLE entry (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  project_id uuid REFERENCES project (id) ON DELETE SET NULL,
  note text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  -- both ends are cut to whole minutes, so reports and CSV add up to the same number
  started_at timestamptz(3) NOT NULL,
  ended_at timestamptz(3),
  source text NOT NULL CHECK (source IN ('timer', 'manual', 'focus')),
  -- the id of the focus session an entry was counted from
  source_ref text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK (ended_at IS NULL OR ended_at >= started_at)
);

-- one timer runs at a time
CREATE UNIQUE INDEX entry_running_key ON entry (user_id) WHERE ended_at IS NULL;
CREATE UNIQUE INDEX entry_source_ref_key ON entry (user_id, source_ref) WHERE source_ref IS NOT NULL;
CREATE INDEX entry_user_id_started_idx ON entry (user_id, started_at DESC);
