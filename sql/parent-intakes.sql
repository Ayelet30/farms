-- להרצה פעם אחת לכל חווה. החליפו את שם הסכמה בשורה הבאה אחרי BEGIN.
begin;
set local search_path = "REPLACE_WITH_FARM_SCHEMA";
do $$
begin
  if not exists (select 1 from public.farms where schema_name = current_schema()) then
    raise exception 'Unknown farm schema';
  end if;
end $$;

create function intake_touch_updated_at() returns trigger language plpgsql as $touch$
begin
  new.updated_at := now();
  return new;
end;
$touch$;

create table child_intakes (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references children(child_uuid),
  assigned_instructor_uid text,
  status text not null default 'DRAFT' check (status in ('DRAFT','WAITING_PARENT','WAITING_INSTRUCTOR','IN_PROGRESS','COMPLETED','CANCELLED')),
  interview_method text check (interview_method in ('PHONE','IN_PERSON','VIDEO')),
  interview_date timestamptz,
  created_by_uid text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  completed_by_uid text,
  unique (child_id, id)
);
comment on column child_intakes.id is 'מזהה ייחודי של האינטק';
comment on column child_intakes.child_id is 'הילד שאליו שייך האינטק';
comment on column child_intakes.assigned_instructor_uid is 'מזהה המדריך האחראי על השיחה';
comment on column child_intakes.status is 'שלב הטיפול בבקשה. WAITING_PARENT מפעיל התראה להורה';
comment on column child_intakes.interview_method is 'אופן השיחה עם ההורים';
comment on column child_intakes.interview_date is 'מועד השיחה עם ההורים';
comment on column child_intakes.created_by_uid is 'מזהה פותח האינטק';
comment on column child_intakes.created_at is 'מועד פתיחת האינטק';
comment on column child_intakes.updated_at is 'מועד השינוי האחרון';
comment on column child_intakes.completed_at is 'מועד השלמת שני חלקי האינטק';
comment on column child_intakes.completed_by_uid is 'מזהה מי שאישר את השלמת האינטק';

alter table child_intakes enable row level security;
revoke all on child_intakes from public, anon, authenticated;
grant select, insert, update, delete on child_intakes to service_role;
create trigger touch_updated_at before update on child_intakes
  for each row execute function intake_touch_updated_at();

create table intake_responses (
  id uuid primary key default gen_random_uuid(),
  intake_id uuid not null references child_intakes(id),
  section text not null check (section in ('PARENT','INSTRUCTOR')),
  answers jsonb not null default '{}' check (jsonb_typeof(answers) = 'object'),
  form_version integer not null default 1 check (form_version > 0),
  filled_by_uid text not null,
  status text not null default 'DRAFT' check (status in ('DRAFT','SUBMITTED')),
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (intake_id, section)
);
comment on column intake_responses.id is 'מזהה רשומת התשובות';
comment on column intake_responses.intake_id is 'האינטק שאליו שייכות התשובות';
comment on column intake_responses.section is 'חלק השאלון שמילא ההורה או המדריך';
comment on column intake_responses.answers is 'תשובות לפי מזהה קבוע של כל שאלה';
comment on column intake_responses.form_version is 'גרסת השאלון שלפיה מולאו התשובות';
comment on column intake_responses.filled_by_uid is 'מזהה ממלא השאלון';
comment on column intake_responses.status is 'מצב המענה בטיוטה או לאחר הגשה';
comment on column intake_responses.submitted_at is 'מועד הגשת החלק הזה בשאלון';
comment on column intake_responses.updated_at is 'מועד שמירת התשובות האחרונה';

alter table intake_responses enable row level security;
revoke all on intake_responses from public, anon, authenticated;
grant select, insert, update, delete on intake_responses to service_role;
create trigger touch_updated_at before update on intake_responses
  for each row execute function intake_touch_updated_at();

create table treatment_goals (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references children(child_uuid),
  intake_id uuid,
  category text,
  title text not null,
  description text,
  baseline text,
  success_criteria text,
  priority integer,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','ACHIEVED','PAUSED','CLOSED')),
  start_date date,
  target_date date,
  achieved_at timestamptz,
  created_by_uid text not null,
  source text not null default 'MANUAL' check (source in ('MANUAL','AI_APPROVED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (child_id, intake_id) references child_intakes(child_id, id)
);
comment on column treatment_goals.id is 'מזהה ייחודי של המטרה';
comment on column treatment_goals.child_id is 'הילד שעבורו הוגדרה המטרה';
comment on column treatment_goals.intake_id is 'האינטק שממנו נגזרה המטרה אם קיים';
comment on column treatment_goals.category is 'תחום הטיפול';
comment on column treatment_goals.title is 'שם קצר למטרה';
comment on column treatment_goals.description is 'תיאור מפורט של המטרה';
comment on column treatment_goals.baseline is 'מצב הילד בתחילת העבודה על המטרה';
comment on column treatment_goals.success_criteria is 'מדדים להערכת השגת המטרה';
comment on column treatment_goals.priority is 'סדר עדיפות כאשר אחד הוא הגבוה ביותר';
comment on column treatment_goals.status is 'מצב המטרה פעילה, הושגה, בהשהיה או הסתיימה';
comment on column treatment_goals.start_date is 'תאריך תחילת העבודה על המטרה';
comment on column treatment_goals.target_date is 'תאריך יעד להשגת המטרה';
comment on column treatment_goals.achieved_at is 'מועד השגת המטרה';
comment on column treatment_goals.created_by_uid is 'מזהה מי שהגדיר את המטרה';
comment on column treatment_goals.source is 'מקור המטרה בהזנה ידנית או בהצעה שאושרה';
comment on column treatment_goals.created_at is 'מועד יצירת המטרה';
comment on column treatment_goals.updated_at is 'מועד העדכון האחרון';

alter table treatment_goals enable row level security;
revoke all on treatment_goals from public, anon, authenticated;
grant select, insert, update, delete on treatment_goals to service_role;
create trigger touch_updated_at before update on treatment_goals
  for each row execute function intake_touch_updated_at();

alter table children add column intake_id uuid,
  add constraint children_current_intake_fk foreign key (child_uuid, intake_id)
    references child_intakes(child_id, id);
comment on column children.intake_id is 'מזהה האינטק הנוכחי של הילד. היסטוריית האינטקים נשמרת לפי מזהה הילד';

create index child_intakes_history on child_intakes(child_id, created_at desc);
create index treatment_goals_child on treatment_goals(child_id, status);

-- בשלב זה ההורה יכול לקרוא רק את פרטי הרשימה. יצירה ועדכון יבוצעו דרך השרת.
grant select (id, child_id, created_at, status) on child_intakes to authenticated;
do $$
declare
  farm_id text;
begin
  select id::text into strict farm_id from public.farms where schema_name = current_schema();
  execute format($policy$
    create policy parent_intake_list on child_intakes for select to authenticated
    using (
      auth.jwt()->>'tenant_id' = %L
      and auth.jwt()->>'role_in_tenant' = 'parent'
      and status <> 'DRAFT'
      and exists (
        select 1 from children c where c.child_uuid = child_intakes.child_id
        and c.parent_uid = auth.jwt()->>'sub'
      )
    )
  $policy$, farm_id);
end $$;

commit;
