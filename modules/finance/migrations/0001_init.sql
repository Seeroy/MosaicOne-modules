-- money is a whole number of minor units of a currency, days are the owner's calendar days as text
CREATE TABLE account (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  kind text NOT NULL CHECK (kind IN ('card', 'cash', 'savings', 'other')),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  opening bigint NOT NULL DEFAULT 0,
  is_default boolean NOT NULL DEFAULT false,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX account_name_idx ON account (user_id, lower(name));
CREATE UNIQUE INDEX account_default_idx ON account (user_id) WHERE is_default;

CREATE TABLE category (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('expense', 'income')),
  -- set on the categories the package brings, whose name follows the language until the owner renames it
  builtin text,
  name text CHECK (char_length(name) BETWEEN 1 AND 60),
  icon text NOT NULL,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK (builtin IS NOT NULL OR name IS NOT NULL)
);

CREATE UNIQUE INDEX category_builtin_idx ON category (user_id, builtin) WHERE builtin IS NOT NULL;
CREATE INDEX category_user_idx ON category (user_id, kind);

-- "a merchant that contains this goes to that category", what the owner has taught
CREATE TABLE rule (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  pattern text NOT NULL CHECK (char_length(pattern) BETWEEN 2 AND 80),
  category_id uuid NOT NULL REFERENCES category (id) ON DELETE CASCADE,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX rule_pattern_idx ON rule (user_id, pattern);

CREATE TABLE statement_import (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  account_id uuid NOT NULL REFERENCES account (id) ON DELETE CASCADE,
  file_name text NOT NULL,
  -- the read rows, kept while the owner looks them over
  rows jsonb NOT NULL,
  status text NOT NULL DEFAULT 'preview' CHECK (status IN ('preview', 'applied', 'reverted')),
  added integer NOT NULL DEFAULT 0,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  applied_at timestamptz(3)
);

CREATE INDEX import_user_idx ON statement_import (user_id, created_at DESC);

CREATE TABLE operation (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('expense', 'income', 'transfer')),
  day text NOT NULL CHECK (day ~ '^\d{4}-\d{2}-\d{2}$'),
  time text CHECK (time ~ '^\d{2}:\d{2}$'),
  account_id uuid NOT NULL REFERENCES account (id) ON DELETE CASCADE,
  -- in the minor units of the account's currency, the direction is the kind
  amount bigint NOT NULL CHECK (amount > 0),
  to_account_id uuid REFERENCES account (id) ON DELETE CASCADE,
  to_amount bigint CHECK (to_amount > 0),
  category_id uuid REFERENCES category (id) ON DELETE SET NULL,
  merchant text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  source text NOT NULL CHECK (source IN ('manual', 'phrase', 'receipt', 'import')),
  -- the fiscal numbers of a receipt, so that one receipt is charged once
  receipt_key text,
  import_id uuid REFERENCES statement_import (id) ON DELETE SET NULL,
  -- what the statement said, so that the same line of a second file is recognised
  import_key text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK ((kind = 'transfer') = (to_account_id IS NOT NULL AND to_amount IS NOT NULL)),
  CHECK (kind = 'transfer' OR (to_account_id IS NULL AND to_amount IS NULL)),
  CHECK (to_account_id IS DISTINCT FROM account_id),
  CHECK (kind <> 'transfer' OR category_id IS NULL)
);

CREATE INDEX operation_day_idx ON operation (user_id, day DESC);
CREATE INDEX operation_account_idx ON operation (user_id, account_id);
CREATE INDEX operation_to_account_idx ON operation (user_id, to_account_id);
CREATE UNIQUE INDEX operation_receipt_idx ON operation (user_id, receipt_key) WHERE receipt_key IS NOT NULL;
CREATE INDEX operation_import_idx ON operation (user_id, import_id);

-- a limit on the spending of a calendar month, the same one every month
CREATE TABLE budget (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  -- null stands for all spending
  category_id uuid REFERENCES category (id) ON DELETE CASCADE,
  amount bigint NOT NULL CHECK (amount > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX budget_category_idx ON budget (user_id, category_id) NULLS NOT DISTINCT;

-- the warnings already sent, one for a threshold of a budget in a month
CREATE TABLE budget_notice (
  user_id uuid NOT NULL,
  budget_id uuid NOT NULL REFERENCES budget (id) ON DELETE CASCADE,
  month text NOT NULL CHECK (month ~ '^\d{4}-\d{2}$'),
  threshold smallint NOT NULL CHECK (threshold IN (80, 100)),
  PRIMARY KEY (budget_id, month, threshold)
);
