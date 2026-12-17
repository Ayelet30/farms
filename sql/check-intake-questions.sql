-- Read-only. Inspect the question table without returning questions or responses.
select 'constraint' as kind, conname as name, pg_get_constraintdef(oid) as definition
from pg_constraint where conrelid = 'moacha_atarim_app.intake_questions'::regclass
union all
select 'index', indexname, indexdef from pg_indexes
where schemaname='moacha_atarim_app' and tablename='intake_questions'
union all
select 'column', column_name, concat(udt_name, ' length=', character_maximum_length,
  ' nullable=', is_nullable, ' default=', column_default)
from information_schema.columns
where table_schema='moacha_atarim_app' and table_name='intake_questions'
union all
select 'trigger', tgname, pg_get_triggerdef(oid) from pg_trigger
where tgrelid='moacha_atarim_app.intake_questions'::regclass and not tgisinternal
order by 1,2;
