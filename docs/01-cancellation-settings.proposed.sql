-- REVIEW ONLY. Substitute a reviewed schema for each additional farm in
-- the ALTER statement only. Never copy the UPDATE to another farm.
BEGIN;
ALTER TABLE bereshit_farm.farm_settings
  ADD COLUMN IF NOT EXISTS parent_cancel_makeup_allowed boolean,
  ADD COLUMN IF NOT EXISTS farm_cancel_makeup_allowed boolean;

-- Do not initialize multiple historical settings versions. If this table
-- contains several rows, first identify the active row with the farm owner.
DO $guard$
BEGIN
  IF (SELECT count(*) FROM bereshit_farm.farm_settings) <> 1 THEN
    RAISE EXCEPTION 'Review the active farm settings row before initialization';
  END IF;
END;
$guard$;
-- Initialize unset values once. A later manual choice takes precedence.
UPDATE bereshit_farm.farm_settings
SET parent_cancel_makeup_allowed = coalesce(parent_cancel_makeup_allowed, false),
    farm_cancel_makeup_allowed = coalesce(farm_cancel_makeup_allowed, true)
WHERE parent_cancel_makeup_allowed IS NULL OR farm_cancel_makeup_allowed IS NULL;
COMMIT;
