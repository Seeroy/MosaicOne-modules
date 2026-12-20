-- the task of the module "tasks" each lab or homework is shown as
CREATE TABLE task_mirror (
  user_id uuid NOT NULL,
  -- no foreign key: the row outlives a deleted item long enough to take its task away
  item_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('lab', 'homework')),
  -- null: the owner deleted the task, so it is not made again by itself
  task_id uuid,
  -- what both sides last agreed on, which tells whose change a difference is
  title text NOT NULL,
  due_on text CHECK (due_on ~ '^\d{4}-\d{2}-\d{2}$'),
  done boolean NOT NULL,
  -- the rule of a homework a date moved in "tasks" replaced, put back when the date returns
  kept_rule jsonb,
  PRIMARY KEY (user_id, item_id)
);
