ALTER TABLE subscription
  ADD COLUMN icon text,
  ADD COLUMN tone integer CHECK (tone BETWEEN 1 AND 7),
  ADD COLUMN logo text,
  ADD COLUMN note text NOT NULL DEFAULT '',
  ADD COLUMN url text NOT NULL DEFAULT '',
  ADD COLUMN method text NOT NULL DEFAULT '',
  ADD COLUMN reminder_days integer[] NOT NULL DEFAULT '{1}' CHECK (cardinality(reminder_days) <= 5),
  ADD COLUMN finance boolean NOT NULL DEFAULT true;
