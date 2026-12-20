CREATE TABLE subscription (
  id uuid NOT NULL DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  currency char(3) NOT NULL,
  interval_months integer NOT NULL CHECK (interval_months BETWEEN -1 AND 120),
  next_on text NOT NULL,
  anchor_day integer NOT NULL CHECK (anchor_day BETWEEN 1 AND 31),
  trial_until text,
  balance integer CHECK (balance >= 0),
  archived boolean NOT NULL DEFAULT false,
  revision integer NOT NULL DEFAULT 1,
  CHECK ((interval_months = -1) = (balance IS NOT NULL)),
  CHECK (interval_months <> -1 OR trial_until IS NULL),
  PRIMARY KEY (user_id, id)
);

CREATE TABLE payment (
  user_id uuid NOT NULL,
  id uuid NOT NULL,
  subscription_id uuid NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  currency char(3) NOT NULL,
  paid_on text NOT NULL,
  PRIMARY KEY (user_id, id),
  FOREIGN KEY (user_id, subscription_id) REFERENCES subscription (user_id, id) ON DELETE CASCADE
);

CREATE INDEX payment_subscription_idx ON payment (user_id, subscription_id);
CREATE INDEX payment_paid_on_idx ON payment (user_id, paid_on DESC);
