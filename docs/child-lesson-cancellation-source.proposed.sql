-- הצעה לעיון בלבד. נדרשים אישור נפרד ואימות הסכמה וההרשאות לפני יישום.
-- דוגמה לחווה אחת בלבד. אין הסבה של רשומות עבר ואין ערך ברירת מחדל.
-- יש לתאם את הכותבים המורשים ואת הרשאות העמודה לפני הפעלתם.
BEGIN;
ALTER TABLE bereshit_farm.lesson_occurrence_exceptions
  ADD COLUMN cancellation_source text
  CONSTRAINT lesson_occurrence_cancellation_source_check
  CHECK (cancellation_source IN ('parent', 'farm'));

COMMENT ON COLUMN bereshit_farm.lesson_occurrence_exceptions.cancellation_source IS
  'Business origin of this cancellation. NULL for unknown. Independent of operator role, billing and makeup.';
-- הדוגמה אינה מאשרת שינוי. גם בהרצה לבדיקת תחביר העסקה תבוטל.
ROLLBACK;
