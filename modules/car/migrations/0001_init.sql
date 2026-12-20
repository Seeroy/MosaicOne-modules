-- money is a whole number of minor units of the car's currency, fuel is millilitres, distance is kilometres
-- calendar days (insurance, drivers, sale) are text YYYY-MM-DD, moments of records are timestamps

CREATE TABLE car (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  make text CHECK (char_length(make) <= 40),
  model text CHECK (char_length(model) <= 60),
  year integer CHECK (year BETWEEN 1900 AND 2100),
  color text CHECK (char_length(color) <= 40),
  plate text CHECK (char_length(plate) <= 15),
  body_type text CHECK (body_type IN ('sedan', 'hatchback', 'liftback', 'wagon', 'crossover', 'suv', 'coupe', 'convertible', 'minivan', 'pickup', 'van', 'other')),
  engine_cc integer CHECK (engine_cc BETWEEN 1 AND 20000),
  power_hp integer CHECK (power_hp BETWEEN 1 AND 2000),
  fuel_type text NOT NULL DEFAULT 'petrol' CHECK (fuel_type IN ('petrol', 'diesel', 'lpg', 'electric', 'hybrid')),
  tank_liters integer CHECK (tank_liters BETWEEN 1 AND 500),
  initial_odometer integer NOT NULL DEFAULT 0 CHECK (initial_odometer BETWEEN 0 AND 5000000),
  currency text NOT NULL DEFAULT 'RUB' CHECK (currency ~ '^[A-Z]{3}$'),
  is_current boolean NOT NULL DEFAULT false,
  -- a car that left the garage keeps its whole journal, a sale adds what it went for
  archived_at timestamptz(3),
  sold_on text CHECK (sold_on ~ '^\d{4}-\d{2}-\d{2}$'),
  sold_odometer integer CHECK (sold_odometer BETWEEN 0 AND 5000000),
  sold_price bigint CHECK (sold_price >= 0),
  archive_note text CHECK (char_length(archive_note) <= 300),
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK (NOT (is_current AND archived_at IS NOT NULL))
);

CREATE UNIQUE INDEX car_name_idx ON car (user_id, lower(name));
CREATE UNIQUE INDEX car_current_idx ON car (user_id) WHERE is_current;

CREATE TABLE tire_set (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  car_id uuid NOT NULL REFERENCES car (id) ON DELETE CASCADE,
  brand text CHECK (char_length(brand) <= 40),
  model text CHECK (char_length(model) <= 60),
  size text CHECK (char_length(size) <= 30),
  season text NOT NULL CHECK (season IN ('summer', 'winter', 'all_season')),
  studded boolean,
  dot_week integer CHECK (dot_week BETWEEN 1 AND 53),
  dot_year integer CHECK (dot_year BETWEEN 1990 AND 2100),
  -- distance driven on the set before the journal knew it
  initial_mileage integer NOT NULL DEFAULT 0 CHECK (initial_mileage BETWEEN 0 AND 500000),
  status text NOT NULL DEFAULT 'stored' CHECK (status IN ('mounted', 'stored', 'retired')),
  retired_at timestamptz(3),
  retired_reason text CHECK (retired_reason IN ('sold', 'worn', 'damaged', 'other')),
  storage text CHECK (char_length(storage) <= 120),
  note text CHECK (char_length(note) <= 300),
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX tire_set_car_idx ON tire_set (user_id, car_id, status);

CREATE TABLE tire_wheel (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  set_id uuid NOT NULL REFERENCES tire_set (id) ON DELETE CASCADE,
  position text NOT NULL CHECK (position IN ('front_left', 'front_right', 'rear_left', 'rear_right', 'spare')),
  dot_week integer CHECK (dot_week BETWEEN 1 AND 53),
  dot_year integer CHECK (dot_year BETWEEN 1990 AND 2100),
  note text CHECK (char_length(note) <= 300),
  UNIQUE (set_id, position)
);

-- a stay of a set on the car: the distance driven on it adds up from these
CREATE TABLE tire_mount (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  set_id uuid NOT NULL REFERENCES tire_set (id) ON DELETE CASCADE,
  mounted_at timestamptz(3) NOT NULL,
  mounted_odometer integer NOT NULL CHECK (mounted_odometer BETWEEN 0 AND 5000000),
  removed_at timestamptz(3),
  removed_odometer integer CHECK (removed_odometer BETWEEN 0 AND 5000000)
);

CREATE INDEX tire_mount_set_idx ON tire_mount (user_id, set_id, mounted_at);

CREATE TABLE policy (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  car_id uuid NOT NULL REFERENCES car (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('osago', 'kasko')),
  insurer text CHECK (char_length(insurer) <= 80),
  number text CHECK (char_length(number) <= 40),
  starts_on text NOT NULL CHECK (starts_on ~ '^\d{4}-\d{2}-\d{2}$'),
  ends_on text NOT NULL CHECK (ends_on ~ '^\d{4}-\d{2}-\d{2}$'),
  premium bigint CHECK (premium >= 0),
  unlimited_drivers boolean NOT NULL DEFAULT false,
  usage_months integer CHECK (usage_months BETWEEN 3 AND 12),
  territory text CHECK (char_length(territory) <= 120),
  kt numeric(4, 2),
  sum_insured bigint CHECK (sum_insured >= 0),
  franchise bigint CHECK (franchise >= 0),
  note text CHECK (char_length(note) <= 500),
  -- which of the renewal notices went out: 30, 7 or 1 day
  notified_days integer,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK (ends_on >= starts_on)
);

CREATE INDEX policy_car_idx ON policy (user_id, car_id, kind, ends_on);

CREATE TABLE driver (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  birth_date text CHECK (birth_date ~ '^\d{4}-\d{2}-\d{2}$'),
  license_since text CHECK (license_since ~ '^\d{4}-\d{2}-\d{2}$'),
  -- the known bonus-malus class and the year whose 1 April started the period it holds in
  kbm_class text CHECK (kbm_class IN ('М', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13')),
  kbm_period_year integer,
  is_owner boolean NOT NULL DEFAULT false,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX driver_name_idx ON driver (user_id, lower(name));

CREATE TABLE policy_driver (
  user_id uuid NOT NULL,
  policy_id uuid NOT NULL REFERENCES policy (id) ON DELETE CASCADE,
  driver_id uuid NOT NULL REFERENCES driver (id) ON DELETE CASCADE,
  PRIMARY KEY (policy_id, driver_id)
);

CREATE INDEX policy_driver_user_idx ON policy_driver (user_id, driver_id);

-- a payout of an insurer: one caused by a driver lowers their class in the next period
CREATE TABLE payout (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  driver_id uuid REFERENCES driver (id) ON DELETE CASCADE,
  car_id uuid REFERENCES car (id) ON DELETE SET NULL,
  policy_id uuid REFERENCES policy (id) ON DELETE SET NULL,
  paid_on text NOT NULL CHECK (paid_on ~ '^\d{4}-\d{2}-\d{2}$'),
  amount bigint CHECK (amount >= 0),
  at_fault boolean NOT NULL DEFAULT true,
  note text CHECK (char_length(note) <= 300),
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX payout_user_idx ON payout (user_id, driver_id, paid_on);

-- one line of the journal of a car
CREATE TABLE entry (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  car_id uuid NOT NULL REFERENCES car (id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('fuel', 'repair', 'mileage', 'tires', 'expense')),
  occurred_at timestamptz(3) NOT NULL,
  odometer integer CHECK (odometer BETWEEN 0 AND 5000000),
  cost bigint CHECK (cost >= 0),
  title text CHECK (char_length(title) <= 120),
  place text CHECK (char_length(place) <= 120),
  note text CHECK (char_length(note) <= 1000),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'chat', 'photo', 'voice', 'insurance')),
  volume_ml integer CHECK (volume_ml > 0),
  grade text CHECK (char_length(grade) <= 30),
  full_tank boolean,
  missed_previous boolean,
  onboard_consumption numeric(5, 2),
  tire_action text CHECK (tire_action IN ('seasonal_swap', 'mounting', 'balancing', 'repair', 'purchase', 'storage', 'other')),
  season text CHECK (season IN ('summer', 'winter', 'all_season')),
  category text CHECK (category IN ('wash', 'parking', 'fine', 'insurance', 'tax', 'toll', 'accessories', 'other')),
  -- the payment of a policy, which goes away with it
  policy_id uuid REFERENCES policy (id) ON DELETE CASCADE,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK ((type = 'fuel') = (volume_ml IS NOT NULL)),
  CHECK ((type = 'tires') = (tire_action IS NOT NULL)),
  CHECK ((type = 'expense') = (category IS NOT NULL))
);

CREATE INDEX entry_car_idx ON entry (user_id, car_id, occurred_at DESC);
CREATE INDEX entry_type_idx ON entry (user_id, car_id, type, occurred_at DESC);

CREATE TABLE entry_item (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  entry_id uuid NOT NULL REFERENCES entry (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('work', 'part')),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  quantity numeric(10, 3) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price bigint CHECK (unit_price >= 0),
  position integer NOT NULL DEFAULT 0
);

CREATE INDEX entry_item_entry_idx ON entry_item (user_id, entry_id, position);

-- receipts of records and the photo of a car, the bytes stay in the owner's artifact library
CREATE TABLE file (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  car_id uuid NOT NULL REFERENCES car (id) ON DELETE CASCADE,
  entry_id uuid REFERENCES entry (id) ON DELETE CASCADE,
  policy_id uuid REFERENCES policy (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('receipt', 'photo', 'policy')),
  artifact_id uuid NOT NULL,
  -- a file kept from a chat is read through attachments, one the package stored through artifacts
  origin text NOT NULL CHECK (origin IN ('chat', 'upload')),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 300),
  mime text NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CONSTRAINT file_policy_check CHECK ((role = 'policy') = (policy_id IS NOT NULL))
);

CREATE INDEX file_car_idx ON file (user_id, car_id, role);
CREATE INDEX file_entry_idx ON file (user_id, entry_id);
CREATE UNIQUE INDEX file_entry_artifact_idx ON file (entry_id, artifact_id) WHERE entry_id IS NOT NULL;
CREATE UNIQUE INDEX file_photo_idx ON file (car_id) WHERE role = 'photo';
CREATE INDEX file_policy_idx ON file (user_id, policy_id);
CREATE UNIQUE INDEX file_policy_artifact_idx ON file (policy_id, artifact_id) WHERE policy_id IS NOT NULL;

CREATE TABLE schedule_item (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  car_id uuid NOT NULL REFERENCES car (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  interval_km integer CHECK (interval_km BETWEEN 1 AND 1000000),
  interval_months integer CHECK (interval_months BETWEEN 1 AND 240),
  note text CHECK (char_length(note) <= 300),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('web', 'ai', 'manual')),
  -- extra words that mark a work of a repair as this item
  match_words text[] NOT NULL DEFAULT '{}',
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX schedule_car_idx ON schedule_item (user_id, car_id, position);

CREATE TABLE reminder (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  car_id uuid NOT NULL REFERENCES car (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  interval_km integer CHECK (interval_km BETWEEN 1 AND 1000000),
  interval_months integer CHECK (interval_months BETWEEN 1 AND 240),
  last_done_at timestamptz(3),
  last_done_odometer integer CHECK (last_done_odometer BETWEEN 0 AND 5000000),
  active boolean NOT NULL DEFAULT true,
  schedule_item_id uuid REFERENCES schedule_item (id) ON DELETE SET NULL,
  notified_at timestamptz(3),
  -- the day a snoozed maintenance reminder stays quiet until
  snoozed_until text CHECK (snoozed_until ~ '^\d{4}-\d{2}-\d{2}$'),
  -- the reminder of mosaic.reminders that stands for this one
  hub_reminder_id uuid,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now(),
  CHECK (interval_km IS NOT NULL OR interval_months IS NOT NULL)
);

CREATE INDEX reminder_car_idx ON reminder (user_id, car_id, active);
