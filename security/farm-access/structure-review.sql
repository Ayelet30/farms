-- Read only. Export CSV as sql/local/farm-review/page-1.csv (repeat for page_count).
WITH
params AS (SELECT 1::int AS page_no, 60::int AS chunks_per_page, 24000::int AS chunk_chars),
scope(name, exposed) AS (VALUES
 ('public',true), ('graphql_public',true), ('bereshit_farm',true),
 ('good_point_farm',true), ('moacha_atarim_app',true), ('raanana_farm',true),
 ('toranto_farm',true), ('bereshit_billing_private',false),
 ('bereshit_schedule_private',false), ('billing_reopen_audit',false), ('new_farm',false)),
ns AS MATERIALIZED (
 SELECT n.oid,n.nspname,n.nspowner,n.nspacl,s.exposed
 FROM pg_catalog.pg_namespace n JOIN scope s ON s.name=n.nspname
),
rels AS MATERIALIZED (
 SELECT c.*, n.nspname AS s FROM pg_catalog.pg_class c JOIN ns n ON n.oid=c.relnamespace
 WHERE c.relkind IN ('r','p','v','m','f','S','c')
),
fn AS MATERIALIZED (
 SELECT p.oid,p.proname,p.prokind,p.proowner,p.proacl,p.prosecdef,p.proconfig,
        p.provolatile,p.proleakproof,p.proisstrict,l.lanname,n.nspname AS s
 FROM pg_catalog.pg_proc p JOIN ns n ON n.oid=p.pronamespace
 JOIN pg_catalog.pg_language l ON l.oid=p.prolang
),
types AS MATERIALIZED (
 SELECT t.*,n.nspname AS s FROM pg_catalog.pg_type t JOIN ns n ON n.oid=t.typnamespace
 WHERE t.typtype IN ('d','e','r','m','c','b') AND t.typcategory <> 'A'
),
attrs AS MATERIALIZED (
 SELECT a.*,c.s,c.relname FROM pg_catalog.pg_attribute a JOIN rels c ON c.oid=a.attrelid
 WHERE a.attnum>0 AND NOT a.attisdropped
),
-- Reuse effective-role checks from before.sql. Here preserve the grant chain and
-- distinguish PostgreSQL defaults (NULL ACL) from explicit empty ACLs.
acl_sources(cls,id,sub,acl,implicit) AS (
 SELECT 'pg_namespace',oid,0,coalesce(nspacl,acldefault('n',nspowner)),nspacl IS NULL FROM ns
 UNION ALL SELECT 'pg_class',oid,0,coalesce(relacl,acldefault(
   CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner)),relacl IS NULL FROM rels
 UNION ALL SELECT 'pg_class',attrelid,attnum,attacl,false FROM attrs WHERE attacl IS NOT NULL
 UNION ALL SELECT 'pg_proc',oid,0,coalesce(proacl,acldefault('f',proowner)),proacl IS NULL FROM fn
 UNION ALL SELECT 'pg_type',oid,0,coalesce(typacl,acldefault('T',typowner)),typacl IS NULL FROM types
 UNION ALL SELECT 'pg_default_acl',oid,0,defaclacl,false FROM pg_catalog.pg_default_acl
  WHERE defaclnamespace=0 OR defaclnamespace IN (SELECT oid FROM ns)
),
acls AS MATERIALIZED (
 SELECT a.cls,a.id,a.sub,a.implicit,
 coalesce(jsonb_agg(jsonb_build_array(x.grantor,x.grantee,x.privilege_type,x.is_grantable)
   ORDER BY x.grantor,x.grantee,x.privilege_type,x.is_grantable)
   FILTER (WHERE x.grantor IS NOT NULL),'[]'::jsonb) grants
 FROM acl_sources a LEFT JOIN LATERAL aclexplode(a.acl) x ON true GROUP BY 1,2,3,4
),
-- Address = catalog, OID, sub-ID. DDL / expressions are kept apart from safe metadata.
objects(kind,cls,id,sub,meta,body,hold) AS MATERIALIZED (
 SELECT 'schema','pg_namespace',oid,0,
   jsonb_build_object('s',nspname,'owner',nspowner,'exposed',exposed),NULL::text,false FROM ns
 UNION ALL
 SELECT 'routine','pg_proc',p.oid,0,jsonb_build_object(
   's',p.s,'name',p.proname,'signature',pg_get_function_identity_arguments(p.oid),
   'owner',p.proowner,'kind',p.prokind,'language',p.lanname,'definer',p.prosecdef,
   'strict',p.proisstrict,'volatility',p.provolatile,'leakproof',p.proleakproof,
   'search_path',ARRAY(SELECT v FROM unnest(p.proconfig) v WHERE v LIKE 'search_path=%')),
   CASE WHEN p.prokind<>'a' THEN pg_get_functiondef(p.oid) END,
   p.prokind='a' OR EXISTS(SELECT FROM unnest(p.proconfig) v WHERE v NOT LIKE 'search_path=%')
 FROM fn p
 UNION ALL
 SELECT 'relation','pg_class',c.oid,0,jsonb_build_object(
   's',s,'name',relname,'kind',relkind,'owner',relowner,'rls',relrowsecurity,'force',relforcerowsecurity,
   'persistence',relpersistence,'replica_identity',relreplident,'partition',relispartition,
   'parents',ARRAY(SELECT inhparent FROM pg_catalog.pg_inherits WHERE inhrelid=c.oid ORDER BY inhseqno),
   'options',ARRAY(SELECT o FROM unnest(reloptions) o WHERE split_part(o,'=',1) IN
      ('security_barrier','security_invoker','check_option','fillfactor'))),
   CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(c.oid,false)
        WHEN relkind='p' THEN pg_get_partkeydef(c.oid) END,false FROM rels c
 UNION ALL
 SELECT 'partition_bound','pg_class',oid,0,'{}'::jsonb,pg_get_expr(relpartbound,oid),false
 FROM rels WHERE relispartition
 UNION ALL
 SELECT 'column','pg_class',a.attrelid,a.attnum,jsonb_build_object(
   'name',a.attname,'type',format_type(a.atttypid,a.atttypmod),'type_oid',a.atttypid,
   'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,
   'collation',NULLIF(a.attcollation,0)::regcollation::text,'local',a.attislocal,
   'default_oid',d.oid),NULL,false
 FROM attrs a LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
 UNION ALL
 SELECT 'default','pg_attrdef',d.oid,0,jsonb_build_object('table',adrelid,'column',adnum),
   pg_get_expr(d.adbin,d.adrelid),false FROM pg_catalog.pg_attrdef d JOIN rels c ON c.oid=d.adrelid
 UNION ALL
 SELECT 'sequence','pg_class',q.seqrelid,0,jsonb_build_object('type',format_type(q.seqtypid,NULL),
   'start',seqstart,'increment',seqincrement,'min',seqmin,'max',seqmax,'cache',seqcache,'cycle',seqcycle),
   NULL,false FROM pg_catalog.pg_sequence q JOIN rels c ON c.oid=q.seqrelid
 UNION ALL
 SELECT 'type','pg_type',t.oid,0,jsonb_build_object('s',s,'name',typname,'kind',typtype,
   'owner',typowner,'relation',typrelid,'base',format_type(typbasetype,typtypmod),
   'array',typarray,'not_null',typnotnull,'range_base',format_type(r.rngsubtype,NULL)),
   CASE WHEN typtype='e' THEN (SELECT jsonb_agg(enumlabel ORDER BY enumsortorder)::text
     FROM pg_catalog.pg_enum WHERE enumtypid=t.oid)
   WHEN typdefaultbin IS NOT NULL THEN pg_get_expr(typdefaultbin,0) ELSE typdefault END,false
 FROM types t LEFT JOIN pg_catalog.pg_range r ON r.rngtypid=t.oid
 UNION ALL
 SELECT 'constraint','pg_constraint',k.oid,0,jsonb_build_object('name',conname,'table',conrelid,
   'type',contypid,'kind',contype,'references',confrelid,'index',conindid,'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred,'parent',conparentid,'local',conislocal),
   pg_get_constraintdef(k.oid,false),false FROM pg_catalog.pg_constraint k
 WHERE k.conrelid IN (SELECT oid FROM rels) OR k.contypid IN (SELECT oid FROM types)
 UNION ALL
 SELECT 'index','pg_class',i.indexrelid,0,jsonb_build_object('table',i.indrelid,'name',ic.relname,
   'owner',ic.relowner,'valid',indisvalid,'ready',indisready,'unique',indisunique,'primary',indisprimary,
   'clustered',indisclustered,'replica',indisreplident),pg_get_indexdef(i.indexrelid),false
 FROM pg_catalog.pg_index i JOIN rels c ON c.oid=i.indrelid JOIN pg_catalog.pg_class ic ON ic.oid=i.indexrelid
 UNION ALL
 SELECT 'trigger','pg_trigger',t.oid,0,jsonb_build_object('name',tgname,'table',tgrelid,
   'relation',tgrelid::regclass::text,'function',tgfoid,'enabled',tgenabled,'internal',tgisinternal,
   'constraint',tgconstraint,'parent',tgparentid),
   CASE WHEN NOT tgisinternal THEN pg_get_triggerdef(t.oid,false) END,t.tgnargs>0 AND NOT tgisinternal
 FROM pg_catalog.pg_trigger t WHERE t.tgrelid IN (SELECT oid FROM rels) OR t.tgfoid IN (SELECT oid FROM fn)
 UNION ALL
 SELECT 'event_trigger','pg_event_trigger',e.oid,0,jsonb_build_object('name',evtname,'owner',evtowner,
   'event',evtevent,'function',evtfoid,'enabled',evtenabled,'tags',evttags),NULL,false
 FROM pg_catalog.pg_event_trigger e WHERE evtfoid IN (SELECT oid FROM fn)
 UNION ALL
 SELECT 'rule','pg_rewrite',w.oid,0,jsonb_build_object('table',w.ev_class,'name',w.rulename,
   'enabled',w.ev_enabled),CASE WHEN w.rulename<>'_RETURN' THEN pg_get_ruledef(w.oid,false) END,false
 FROM pg_catalog.pg_rewrite w JOIN rels c ON c.oid=w.ev_class
 UNION ALL
 SELECT 'policy','pg_policy',p.oid,0,jsonb_build_object('table',polrelid,'name',polname,
   'permissive',polpermissive,'command',polcmd,'roles',polroles),
   jsonb_build_object('using',pg_get_expr(polqual,polrelid),
     'check',pg_get_expr(polwithcheck,polrelid))::text,false
 FROM pg_catalog.pg_policy p JOIN rels c ON c.oid=p.polrelid
 UNION ALL
 SELECT 'default_acl','pg_default_acl',oid,0,jsonb_build_object('owner',defaclrole,
   'namespace',defaclnamespace,'kind',defaclobjtype),NULL,false FROM pg_catalog.pg_default_acl
 WHERE defaclnamespace=0 OR defaclnamespace IN (SELECT oid FROM ns)
 UNION ALL
 SELECT 'extension','pg_extension',e.oid,0,jsonb_build_object('name',extname,
   'version',extversion,'schema',n.nspname,'owner',extowner),NULL,false
 FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace
 UNION ALL
 SELECT 'role','pg_authid',r.oid,0,jsonb_build_object('name',rolname,'super',rolsuper,
   'bypass',rolbypassrls,'inherit',rolinherit,'login',rolcanlogin,'create_role',rolcreaterole),
   NULL,false FROM pg_catalog.pg_roles r
 UNION ALL
 SELECT 'membership','pg_auth_members',coalesce((to_jsonb(m)->>'oid')::oid,
   (row_number() OVER (ORDER BY roleid,member,grantor))::oid),0,jsonb_build_object('role',roleid,
   'member',member,'grantor',grantor,'admin',admin_option,
   'inherit',to_jsonb(m)->'inherit_option','set',to_jsonb(m)->'set_option'),NULL,false FROM pg_catalog.pg_auth_members m
),
addresses AS MATERIALIZED (
 SELECT DISTINCT ('pg_catalog.'||cls)::regclass::oid AS classid,id AS objid FROM objects
),
edges AS MATERIALIZED (
 SELECT d.* FROM pg_catalog.pg_depend d
 JOIN addresses a ON a.classid=d.classid AND a.objid=d.objid
 UNION ALL
 SELECT d.* FROM pg_catalog.pg_depend d
 JOIN addresses a ON a.classid=d.refclassid AND a.objid=d.refobjid
 WHERE NOT EXISTS (SELECT FROM addresses i WHERE i.classid=d.classid AND i.objid=d.objid)
),
-- Incoming dependencies outside the 11 schemas are named only, never decompiled.
external_ids AS (
 SELECT classid,objid FROM edges UNION SELECT refclassid,refobjid FROM edges
 EXCEPT SELECT classid,objid FROM addresses
),
records AS (
 SELECT o.kind,o.cls,o.id,o.sub,o.meta,o.body,o.hold,
   CASE WHEN a.id IS NOT NULL THEN jsonb_build_object('default',a.implicit,'grants',a.grants) END AS acl
 FROM objects o LEFT JOIN acls a USING(cls,id,sub)
 WHERE o.kind NOT IN ('sequence','partition_bound')
 UNION ALL
 SELECT kind,cls,id,sub,meta,body,hold,NULL FROM objects WHERE kind IN ('sequence','partition_bound')
 UNION ALL
 SELECT 'dependencies',classid::regclass::text,objid,0,
   jsonb_agg(jsonb_build_array(objsubid,refclassid::regclass::text,refobjid,refobjsubid,deptype)
     ORDER BY objsubid,refclassid,refobjid,refobjsubid,deptype),NULL,false,NULL
 FROM edges GROUP BY classid,objid
 UNION ALL
 SELECT 'external',e.classid::regclass::text,e.objid,0,
   jsonb_build_object('type',x.type,'schema',x.schema,'name',x.name,'identity',x.identity),NULL,false,NULL
 FROM external_ids e CROSS JOIN LATERAL pg_catalog.pg_identify_object(e.classid,e.objid,0) x
 UNION ALL
 SELECT 'path','pg_db_role_setting',s.setrole,CASE WHEN s.setdatabase=0 THEN 0 ELSE 1 END,
   jsonb_build_object('role',s.setrole,'database_specific',s.setdatabase<>0),opt,false,NULL
 FROM pg_catalog.pg_db_role_setting s CROSS JOIN LATERAL unnest(s.setconfig) opt
 WHERE s.setdatabase IN (0,(SELECT oid FROM pg_catalog.pg_database WHERE datname=current_database()))
   AND split_part(opt,'=',1)='search_path'
),
-- No settings except search_path, function call results, pg_stat, pg_description, data rows,
-- sequence values, FDW options, user mappings, auth records or Vault entries.
-- Deny the WHOLE fragment before serialization, even if a marker crosses a chunk.
patterns AS (
 SELECT
 $guard$(://|-----BEGIN|eyJ[A-Za-z0-9_-]{6,}\.|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(sb_(secret|publishable)|sk_(live|test)|gh[pousr]|xox[baprs])[_-]|AKIA[A-Z0-9]{16}|[A-Za-z0-9+/=]{40,}|(^|[^0-9])[0-9]{8,}([^0-9]|$)|(\+972|0[257][0-9])[- .]?[0-9]{3}[- .]?[0-9]{4})$guard$::text AS private_value,
 $guard$(pass(word|wd|phrase)|secret|credential|bearer|authorization|api[ _-]?key|access[ _-]?key|private[ _-]?key|client[ _-]?key|service[ _-]?role[ _-]?key|webhook|connection[ _-]?string|smtp|dsn[ :=]|vault\.|decrypted_|set_config[[:space:]]*\(|dblink|http[_\.]|pg_net|net\.|decode[[:space:]]*\(|(token|auth|cookie|session|key|pwd|signature|pin)[^[:alnum:]]{0,12}(:=|=>|=|:|,)[[:space:]]*['"$]|סיסמ|מפתח סודי|אסימון|תעודת זהות|טלפון[ :])$guard$::text AS private_code
),
screen AS MATERIALIZED (
 SELECT r.*,
   (r.kind NOT IN ('dependencies','membership') AND
     (names.txt ~* p.private_value OR names.txt ~* $m$(password[[:space:]]*=|bearer[[:space:]]|secret[[:space:]]*=)$m$)) AS hidden_meta,
   CASE WHEN r.hold THEN 'manual'
        WHEN r.body ~* $m$(\m(pwd|pass|token|apikey|signature|api_token|cookie|authorization|passphrase)\M|\mjwt\M(?!\()|[A-F0-9]{8}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{12}|[A-Za-z0-9_+/-]{28,}={0,2}['"]|\m(COPY|PROGRAM)\M)$m$ THEN 'manual'
        WHEN r.body ~* $m$((access|refresh|auth|api|supabase|stripe|signing|encryption|session|service|anon)[_-]?(token|key)|\+972|(^|[^0-9])0[23489][- .][0-9]{3}[- .]?[0-9]{4}|[0-9]{4}([ -][0-9]{4}){3}|[0-9]{1,3}(\.[0-9]{1,3}){3}|(key|auth|pass|pwd|token|pin|code)[[:space:]]*(text|varchar)?[[:space:]]*(DEFAULT|:=|=|=>)[[:space:]]*['"$])$m$ THEN 'manual'
        WHEN r.body ~* p.private_value OR r.body ~* p.private_code THEN 'sensitive'
   END AS blocked
 FROM records r CROSS JOIN patterns p
 CROSS JOIN LATERAL (SELECT concat_ws(' ',r.meta->>'s',r.meta->>'name',r.meta->>'schema',
   r.meta->>'search_path',r.meta->>'type',r.meta->>'identity',r.meta->>'signature',
   r.meta->>'relation',r.meta->>'collation',r.meta->>'base',r.meta->>'range_base',
   r.meta->>'language',r.meta->>'tags',r.meta->>'version') AS txt) names
),
original_safe AS (
 SELECT kind,cls,id,sub,(hidden_meta OR blocked IS NOT NULL) AS withheld,jsonb_build_array(kind,cls,id,sub,
   CASE WHEN NOT hidden_meta THEN meta END,
   CASE WHEN NOT hidden_meta AND blocked IS NULL THEN body END,
   CASE WHEN hidden_meta THEN 'metadata' ELSE blocked END,acl)::text AS line
 FROM screen
),
original_bundle AS MATERIALIZED (
 SELECT string_agg(line,E'\n' ORDER BY kind COLLATE "C",cls COLLATE "C",id,sub) AS data,
        count(*) AS record_count,count(*) FILTER (WHERE withheld) AS withheld_count FROM original_safe
),
candidates AS MATERIALIZED (
  SELECT s.kind,s.cls,s.id,s.sub,s.meta,s.body,s.hold,s.acl,regexp_replace(
    replace(s.body,'''request.jwt.claims''','''request_claims'''),
    '(^|[^[:alnum:]])(secretary|secretarial)(?=[^[:alnum:]]|$)', '\1office','gi') AS probe
  FROM screen s
  WHERE NOT s.hidden_meta AND s.blocked IS NOT NULL AND NOT s.hold
    AND s.kind IN ('routine','relation','trigger','policy','rule','constraint','index','default')
    AND s.body IS NOT NULL
),
recheck AS MATERIALIZED (
 SELECT r.*,
   (r.kind NOT IN ('dependencies','membership') AND
     (names.txt ~* p.private_value OR names.txt ~* $m$(password[[:space:]]*=|bearer[[:space:]]|secret[[:space:]]*=)$m$)) AS hidden_meta,
   CASE WHEN r.hold THEN 'manual'
        WHEN r.probe ~* $m$(\m(pwd|pass|token|apikey|signature|api_token|cookie|authorization|passphrase)\M|\mjwt\M(?!\()|[A-F0-9]{8}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{12}|[A-Za-z0-9_+/-]{28,}={0,2}['"]|\m(COPY|PROGRAM)\M)$m$ THEN 'manual'
        WHEN r.probe ~* $m$((access|refresh|auth|api|supabase|stripe|signing|encryption|session|service|anon)[_-]?(token|key)|\+972|(^|[^0-9])0[23489][- .][0-9]{3}[- .]?[0-9]{4}|[0-9]{4}([ -][0-9]{4}){3}|[0-9]{1,3}(\.[0-9]{1,3}){3}|(key|auth|pass|pwd|token|pin|code)[[:space:]]*(text|varchar)?[[:space:]]*(DEFAULT|:=|=|=>)[[:space:]]*['"$])$m$ THEN 'manual'
        WHEN r.probe ~* p.private_value OR r.probe ~* p.private_code THEN 'sensitive'
   END AS blocked
 FROM candidates r CROSS JOIN patterns p
 CROSS JOIN LATERAL (SELECT concat_ws(' ',r.meta->>'s',r.meta->>'name',r.meta->>'schema',
   r.meta->>'search_path',r.meta->>'type',r.meta->>'identity',r.meta->>'signature',
   r.meta->>'relation',r.meta->>'collation',r.meta->>'base',r.meta->>'range_base',
   r.meta->>'language',r.meta->>'tags',r.meta->>'version') AS txt) names
),
safe AS (
  SELECT s.kind,s.cls,s.id,s.sub,
    (r.id IS NULL OR r.blocked IS NOT NULL OR r.hidden_meta OR r.probe=s.body) AS withheld,
    jsonb_build_array(s.kind,s.cls,s.id,s.sub,
      jsonb_build_object('original_reason',s.blocked,
        'role_word',coalesce(s.body ~* '(^|[^[:alnum:]])(secretary|secretarial)(?=[^[:alnum:]]|$)',false),
        'claims_setting',coalesce(position('''request.jwt.claims''' in s.body)>0,false),
        'updatable',CASE WHEN s.kind='relation' AND s.meta->>'kind'='v'
           THEN pg_relation_is_updatable(s.id,true) END),
      CASE WHEN r.blocked IS NULL AND NOT r.hidden_meta AND r.probe<>s.body THEN s.body END,
      CASE WHEN s.hidden_meta THEN 'metadata'
        WHEN r.id IS NULL OR r.probe=s.body THEN s.blocked ELSE r.blocked END,NULL)::text AS line
  FROM screen s LEFT JOIN recheck r USING(kind,cls,id,sub)
  WHERE s.blocked IS NOT NULL OR s.hidden_meta
),
bundle AS MATERIALIZED (
 SELECT string_agg(line,E'\n' ORDER BY kind COLLATE "C",cls COLLATE "C",id,sub) AS data,
        count(*) AS record_count,count(*) FILTER (WHERE withheld) AS withheld_count FROM safe
),
snapshot AS MATERIALIZED (
 SELECT b.*,p.*,encode(sha256(convert_to(data,'UTF8')),'hex') AS export_id,
   ceil(length(data)::numeric/p.chunk_chars)::int AS total_chunks
 FROM bundle b CROSS JOIN params p
)
SELECT 'farm-review-v1' AS format, current_setting('server_version_num') AS pg_version, (SELECT encode(sha256(convert_to(data,'UTF8')),'hex') FROM original_bundle) AS original_id,
       export_id, page_no, ceil(total_chunks::numeric/chunks_per_page)::int AS page_count,
       i AS chunk_no,total_chunks,record_count,withheld_count,
       '>'||substr(data,(i-1)*chunk_chars+1,chunk_chars) AS payload
FROM snapshot CROSS JOIN LATERAL generate_series((page_no-1)*chunks_per_page+1,
   least(total_chunks,page_no*chunks_per_page)) i
ORDER BY i;
