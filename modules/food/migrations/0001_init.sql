-- figures of a product are per 100 g; a recipe keeps its ingredients and what the cooked dish weighs
CREATE TABLE product (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('food', 'recipe')),
  name text NOT NULL CHECK (name <> ''),
  brand text NOT NULL DEFAULT '',
  barcode text CHECK (barcode ~ '^\d{8,14}$'),
  kcal double precision NOT NULL CHECK (kcal BETWEEN 0 AND 900),
  protein double precision CHECK (protein BETWEEN 0 AND 100),
  fat double precision CHECK (fat BETWEEN 0 AND 100),
  carbs double precision CHECK (carbs BETWEEN 0 AND 100),
  portion_grams double precision CHECK (portion_grams > 0 AND portion_grams <= 5000),
  cooked_grams double precision CHECK (cooked_grams > 0 AND cooked_grams <= 50000),
  ingredients jsonb,
  favorite boolean NOT NULL DEFAULT false,
  origin text NOT NULL CHECK (origin IN ('own', 'openfoodfacts')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_owner ON product (user_id, lower(name));
CREATE UNIQUE INDEX product_barcode ON product (user_id, barcode) WHERE barcode IS NOT NULL;

-- one eating occasion; date and time are the wall clock of the owner
CREATE TABLE meal (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  date text NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  time text CHECK (time ~ '^\d{2}:\d{2}$'),
  kind text NOT NULL CHECK (kind IN ('breakfast', 'lunch', 'dinner', 'snack')),
  note text NOT NULL DEFAULT '',
  source text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX meal_owner ON meal (user_id, date DESC);

-- the figures of an item are for its own portion, so a later change of a product rewrites no past day
CREATE TABLE meal_item (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  meal_id uuid NOT NULL REFERENCES meal (id) ON DELETE CASCADE,
  position integer NOT NULL,
  product_id uuid REFERENCES product (id) ON DELETE SET NULL,
  name text NOT NULL CHECK (name <> ''),
  grams double precision CHECK (grams > 0 AND grams <= 10000),
  kcal double precision NOT NULL CHECK (kcal BETWEEN 0 AND 20000),
  protein double precision CHECK (protein >= 0),
  fat double precision CHECK (fat >= 0),
  carbs double precision CHECK (carbs >= 0),
  estimated boolean NOT NULL DEFAULT false
);
CREATE INDEX meal_item_meal ON meal_item (meal_id, position);

CREATE TABLE water (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  date text NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  ml integer NOT NULL CHECK (ml BETWEEN 1 AND 3000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX water_owner ON water (user_id, date);

CREATE TABLE photo (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL,
  status text NOT NULL CHECK (status IN ('queued', 'reading', 'ready', 'failed')),
  date text NOT NULL,
  time text,
  kind text NOT NULL CHECK (kind IN ('breakfast', 'lunch', 'dinner', 'snack')),
  hint text NOT NULL DEFAULT '',
  error text,
  items jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX photo_owner ON photo (user_id, created_at DESC);

-- the pictures are dropped as soon as they are read
CREATE TABLE photo_image (
  photo_id uuid NOT NULL REFERENCES photo (id) ON DELETE CASCADE,
  position integer NOT NULL,
  mime text NOT NULL,
  data bytea NOT NULL,
  PRIMARY KEY (photo_id, position)
);
