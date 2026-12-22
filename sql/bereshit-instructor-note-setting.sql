-- Bereshit only. Existing farm policy stays mandatory until explicitly changed.
BEGIN;
SET LOCAL lock_timeout = '2s';
ALTER TABLE bereshit_farm.farm_settings
  ADD COLUMN IF NOT EXISTS require_instructor_note_on_presence boolean NOT NULL DEFAULT true;
NOTIFY pgrst, 'reload schema';
COMMIT;

SELECT require_instructor_note_on_presence
FROM bereshit_farm.farm_settings
WHERE id = '00000000-0000-0000-0000-000000000001';
