-- an expense another package asked for, found again by its key so that a repeated call records nothing twice
CREATE TABLE external_expense (
  user_id uuid NOT NULL,
  key text NOT NULL CHECK (char_length(key) BETWEEN 1 AND 200),
  operation_id uuid NOT NULL REFERENCES operation (id) ON DELETE CASCADE,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);

CREATE INDEX external_expense_operation_idx ON external_expense (user_id, operation_id);
