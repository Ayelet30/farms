-- Test metadata only. No file is uploaded to Storage.
begin;
set local search_path = "moacha_atarim_app", pg_temp;
lock table child_documents in share row exclusive mode;
with candidate as (
  select c.child_uuid, c.first_name, c.last_name
  from children c
  where c.child_uuid = '09c0439d-a664-4e50-8b13-3736e18c2d96'::uuid
    and not exists (select from child_documents d where d.child_id=c.child_uuid and d.document_type='INTAKE')
), added as (
  insert into child_documents(child_id,document_name,document_type,bucket,file_path)
  select child_uuid,'אינטק בדיקה · scan-test-7df24c','INTAKE','child-documents',
    'moacha_atarim_app/' || child_uuid || '/scan-test-7df24c.pdf'
  from candidate returning id,child_id
)
select added.id, added.child_id, candidate.first_name, candidate.last_name
from added join candidate on candidate.child_uuid=added.child_id;
commit;

-- To remove only this test record, run the following block separately without /* and */.
/*
delete from moacha_atarim_app.child_documents
where child_id='09c0439d-a664-4e50-8b13-3736e18c2d96'::uuid
  and document_type='INTAKE' and document_name='אינטק בדיקה · scan-test-7df24c'
  and file_path='moacha_atarim_app/' || child_id || '/scan-test-7df24c.pdf'
returning id,child_id;
*/
