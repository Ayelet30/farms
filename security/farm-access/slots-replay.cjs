// Exact template allowlist. Only execute in the isolated PGlite fixture.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {id,farms}=require('./fixture.cjs');
const expected=[
  ['bereshit_farm','open_ended_virtual_occurrences',3,'2085db48fa461de711a81062f3826bc25f849bd67be0e32290e7e68949bca951'],
  ['bereshit_farm','hebrew_dow',1,'19dd0164a2e7484a63f37822441f365304dbe1eae168c7164b1298db7c5dcf2a'],
  ['moacha_atarim_app','hebrew_dow',1,'19dd0164a2e7484a63f37822441f365304dbe1eae168c7164b1298db7c5dcf2a'],
  ['moacha_atarim_app','open_ended_virtual_occurrences',3,'2085db48fa461de711a81062f3826bc25f849bd67be0e32290e7e68949bca951'],
  ['moacha_atarim_app','find_series_slots_with_skips',5,'4661e83ab17c029235e34cb2fc060b2bccb6a936b5bd083ff8150672470caf18'],
  ['bereshit_farm','find_series_slots_with_skips',5,'2ba6888268ee11ef04a15a7bebb4e42c88c2fa5778c9f51dbf02fc59c01b7e85'],
  ['moacha_atarim_app','find_makeup_slots_for_lesson_by_id_number',4,'6c181819550fea18897659b67c9ec48ed72df16b10f0858372e7624e85948988'],
  ['moacha_atarim_app','find_open_ended_series_slots_with_skips',3,'d85e103a3a2cfd40954e1acfa492e3426d99aff26efff7f6b947076d63b200ba'],
  ['moacha_atarim_app','get_farm_hours',1,'b421af550ed77d3227d6918818d1d1ba3fe8179e76daf4303f4f235face1d5c8'],
  ['bereshit_farm','get_farm_hours',1,'b421af550ed77d3227d6918818d1d1ba3fe8179e76daf4303f4f235face1d5c8'],
  ['raanana_farm','find_makeup_slots_for_lesson_by_id_number',4,'6c181819550fea18897659b67c9ec48ed72df16b10f0858372e7624e85948988'],
  ['raanana_farm','find_series_slots_with_skips',5,'155332a187a63d6ffca6a6d282664c503daee751621a4ab3a2a9f5cc993154d8'],
  ['raanana_farm','get_farm_hours',1,'b421af550ed77d3227d6918818d1d1ba3fe8179e76daf4303f4f235face1d5c8'],
  ['raanana_farm','hebrew_dow',1,'19dd0164a2e7484a63f37822441f365304dbe1eae168c7164b1298db7c5dcf2a'],
  ['raanana_farm','open_ended_virtual_occurrences',3,'2085db48fa461de711a81062f3826bc25f849bd67be0e32290e7e68949bca951'],
  ['good_point_farm','find_makeup_slots_for_lesson_by_id_number',4,'6c181819550fea18897659b67c9ec48ed72df16b10f0858372e7624e85948988'],
  ['good_point_farm','find_makeup_slots_for_lesson_by_id_number',3,'9e9ebe51e7c09a53b116e884689e8fa448dcca0729a414e6ea427177d241ad35'],
  ['good_point_farm','find_series_slots_with_skips',5,'2ba6888268ee11ef04a15a7bebb4e42c88c2fa5778c9f51dbf02fc59c01b7e85'],
  ['good_point_farm','get_farm_hours',1,'b421af550ed77d3227d6918818d1d1ba3fe8179e76daf4303f4f235face1d5c8'],
  ['good_point_farm','hebrew_dow',1,'19dd0164a2e7484a63f37822441f365304dbe1eae168c7164b1298db7c5dcf2a'],
  ['good_point_farm','open_ended_virtual_occurrences',3,'2085db48fa461de711a81062f3826bc25f849bd67be0e32290e7e68949bca951'],
  ['bereshit_farm','find_open_ended_series_slots_with_skips',5,'ccb38154c4351f042b0c105c921743feabc789250c141e6f732f8b8c3b17c49f'],
  ['raanana_farm','find_open_ended_series_slots_with_skips',5,'ccb38154c4351f042b0c105c921743feabc789250c141e6f732f8b8c3b17c49f'],
  ['good_point_farm','find_open_ended_series_slots_with_skips',5,'ccb38154c4351f042b0c105c921743feabc789250c141e6f732f8b8c3b17c49f'],
  ['bereshit_farm','find_makeup_slots_for_lesson_by_id_number',4,'6c181819550fea18897659b67c9ec48ed72df16b10f0858372e7624e85948988']
];
async function setup(db,records){
  const reviewed=[];
  for(const [s,name,argc,digest] of expected){
    const matches=records.filter(r=>r.kind==='routine' && r.meta?.s===s && r.meta.name===name &&
      r.meta.signature.split(',').length===argc);
    assert.equal(matches.length,1);
    const r=matches[0];
    assert.ok(!r.meta.definer && r.body,'Missing slot definition');
    const src=r.body.replace(/\r/g,'').trim(), canonical=src.replaceAll(s,'fixture');
    assert.ok(createHash('sha256').update(canonical).digest('hex')===digest &&
      canonical.replaceAll('fixture',s)===src, 'Changed schedule template');
    reviewed.push({r,src,s,name,argc});
  }
  await db.exec(`create function public.is_staff() returns boolean language sql stable as $$
     select auth.jwt()->>'role_in_tenant' in ('secretary','manager') $$;
     grant usage on schema auth to authenticated;`);
  for(const s of farms.slice(0,4)){
    await db.exec(`set search_path=${s},public;
      alter table children add birth_date date default '2021-01-01',add gender text;
      alter table lessons add start_time time default '10:00',add end_time time default '10:30',add is_open_ended boolean default false, add day_of_week text default 'חמישי',
        add is_tentative boolean default false,add anchor_week_start date default '2031-12-01',add series_end_date date;
      update lessons set status='אושר',instructor_id=case when child_id='${id(0)}' then 'J' else 'I' end,capacity=1,current_booked=0;
      alter table instructors alter column taught_child_genders type text[] using null;
      update instructors set accepts_makeup_others=true;
      alter table instructor_weekly_availability add start_time time,add end_time time,
        add day_of_week int, add lesson_ridding_type uuid;
      insert into instructor_weekly_availability values ('I','09:00','12:00',4,'${id(8)}');
      alter table riding_types add max_participants int default 1,add name text default 'local',add code text default 'local';
      alter table farm_working_hours add day_of_week int,add is_open boolean,add farm_start time,add farm_end time;
      insert into farm_working_hours(day_of_week,is_open,farm_start,farm_end) values(5,true,'09:00','12:00');
      create type farm_day_off_type as enum ('FULL_DAY','HALF_DAY','HOURS');
      create table farm_settings(updated_at timestamp,lesson_duration_minutes int,series_search_horizon_days int);
      insert into farm_settings values(now(),30,14);
      create table farm_days_off(is_active boolean,day_type farm_day_off_type,start_date date,end_date date,start_time time,end_time time);
      create table instructor_unavailability(instructor_id_number text,all_day boolean,from_ts timestamp,to_ts timestamp);
      grant select on farm_settings,farm_days_off,instructor_unavailability to authenticated;
      reset search_path;`);
  }
  for(const {src} of reviewed) await db.exec(src+';');
  return reviewed.filter(x=>x.name.startsWith('find_'));
}

const changes=[
  ['other child at capacity', ''],
  ['one cancellation',"update lessons set is_cancellation=true where child_id='"+id(1)+"'"],
  ['all cancelled',"update lessons set is_cancellation=true"],
  ['moved to next week',"update lessons set occur_date='2032-01-08'"],
  ['substitute',"update lessons set instructor_id='J'"],
  ['open series',"update lessons set is_open_ended=true,occur_date='2032-01-08'"],
  ['farm closed',"insert into farm_days_off values(true,'FULL_DAY','2032-01-01','2032-01-01',null,null)"],
  ['instructor day off',"insert into instructor_unavailability values('I',true,'2032-01-01','2032-01-01 23:59')"],
  ['partial sick leave',"insert into instructor_unavailability values('I',false,'2032-01-01 09:00','2032-01-01 10:00')"]
];
async function compareSlots(db,routines,call){
  const results=new Map();
  for(const [situation,update] of changes){
    for(const {s,name,argc} of routines){
      const i=farms.indexOf(s);
      const key=[s,name,argc,situation].join('/');
      const d="date '2032-01-01'",kid="'"+id(0)+"'::uuid";
      const args=name.includes('makeup') ? (argc===4?kid+',':'')+"'I'::text,"+d+','+d :
        name.includes('open_ended') ? kid+','+d+",'I'::text"+(argc===5?',10,50':'') :
        kid+','+d+','+d+",1,'I'::text";
      const query='select * from '+s+'.'+name+'('+args+') order by 1,2,3,4';
      try{
        const rows=await call(i,'a','parent',query,i,update);
        results.set(key,JSON.stringify(rows));
        if(!update) {
          assert(rows.length>0,'No legal slots');
          assert(!rows.some(r=>(r.occur_date||r.lesson_date).toISOString().startsWith('2032-01-01')&&r.start_time==='10:00:00'),'Busy slot listed');
          const staff=await call(i,'a','secretary',query);
          assert.deepEqual(rows,staff,'Unexpected staff difference in same fixture');
        }
        if(situation==='farm closed'||situation==='instructor day off')
          assert(!rows.some(r=>String((r.occur_date||r.lesson_date).toISOString()).startsWith('2032-01-01')),'Closed date listed');
      }catch(e){console.error('Fixture stage',key,'code',e.code??'comparison',String(e.message).slice(0,110));throw e;}
    }
  }
  return results;
}
module.exports={setup,compareSlots};
