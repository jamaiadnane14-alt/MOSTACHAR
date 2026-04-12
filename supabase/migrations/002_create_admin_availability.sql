-- Create admin_availability table used by /admin/availability
-- Safe to re-run

CREATE TABLE IF NOT EXISTS admin_availability (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'busy' CHECK (status IN ('available', 'busy')),
  title TEXT NOT NULL DEFAULT 'Occupe',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT admin_availability_valid_range CHECK (end_time > start_time)
);

ALTER TABLE admin_availability
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

ALTER TABLE admin_availability
  ALTER COLUMN title SET DEFAULT 'Occupe',
  ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET DEFAULT now();

UPDATE admin_availability
SET
  title = COALESCE(NULLIF(title, ''), 'Occupe'),
  created_at = COALESCE(created_at, now()),
  updated_at = COALESCE(updated_at, now())
WHERE title IS NULL OR title = '' OR created_at IS NULL OR updated_at IS NULL;

ALTER TABLE admin_availability
  ALTER COLUMN title SET NOT NULL,
  ALTER COLUMN created_at SET NOT NULL,
  ALTER COLUMN updated_at SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'admin_availability_valid_range'
      AND conrelid = 'admin_availability'::regclass
  ) THEN
    ALTER TABLE admin_availability
      ADD CONSTRAINT admin_availability_valid_range
      CHECK (end_time > start_time)
      NOT VALID;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_admin_availability_admin_time
  ON admin_availability(admin_id, start_time);

CREATE INDEX IF NOT EXISTS idx_admin_availability_time
  ON admin_availability(start_time, end_time);

CREATE OR REPLACE FUNCTION set_admin_availability_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_availability_updated_at ON admin_availability;
CREATE TRIGGER trg_admin_availability_updated_at
  BEFORE UPDATE ON admin_availability
  FOR EACH ROW
  EXECUTE FUNCTION set_admin_availability_updated_at();

ALTER TABLE admin_availability ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage own availability" ON admin_availability;
CREATE POLICY "Admins can manage own availability" ON admin_availability
  FOR ALL
  USING (
    admin_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    admin_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Public can read availability" ON admin_availability;
CREATE POLICY "Public can read availability" ON admin_availability
  FOR SELECT USING (true);

GRANT SELECT ON admin_availability TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON admin_availability TO authenticated;
GRANT ALL ON admin_availability TO service_role;
