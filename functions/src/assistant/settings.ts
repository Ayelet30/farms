import type { Access } from './access';
import type { Topic } from './privacy';
import {check,exact} from './contracts';

export const fields = ['cancel_before_hours','parent_cancel_charge_before_deadline',
  'parent_cancel_charge_after_deadline','parent_cancel_charge_timing','farm_cancel_is_billable',
  'farm_cancel_charge_target','updated_at'];

export async function getFarmSettings(access:Access,topic:Topic,signal:AbortSignal) {
  const {data,error} = await access.db.from('farm_settings').select(fields.join(','))
    .order('updated_at',{ascending:false}).limit(2).abortSignal(signal);
  check(!error && Array.isArray(data) && data.length>0,503);
  const row:unknown=data[0];
  check(exact(row,fields) && typeof row.updated_at==='string' && Number.isFinite(Date.parse(row.updated_at)) &&
    (data.length===1 || (data[1] as any).updated_at!==row.updated_at),502);
  const {cancel_before_hours:hours,parent_cancel_charge_before_deadline:before,
    parent_cancel_charge_after_deadline:after,parent_cancel_charge_timing:timing,
    farm_cancel_is_billable:farm, farm_cancel_charge_target:target}=row;
  check([before,after,farm].every(x=>typeof x==='boolean'||x===null) &&
    (hours===null || typeof hours==='number' && Number.isFinite(hours) && hours>=0 && hours<=8760) &&
    (timing===null || timing==='at_cancel' || timing==='at_makeup') &&
    (target===null || target==='cancelled_lesson' || target==='makeup_lesson'),502);
  const rows:string[][]=[];
  const missing:string[]=[];
  if (topic!=='farm') {
    if (hours===null) missing.push('לא נמצא סף ביטול מפורש.');
    else {
      const rule=(charge:unknown)=>charge===false ? 'ללא חיוב' : charge===null ? 'לא הוגדר במפורש' :
        timing==='at_cancel' ? 'חיוב בעת הביטול' : timing==='at_makeup' ? 'חיוב במועד ההשלמה' : 'חיוב, המועד לא תועד';
      rows.push(['הורה · לפחות '+hours+' שעות מראש',rule(before)],['הורה · פחות מ־'+hours+' שעות מראש',rule(after)]);
      if (before===null || after===null || timing===null) missing.push('חלק מהגדרות ההורה אינן מפורשות. יש לבדוק את ההחלטה שנשמרה.');
    }
  }
  if (topic!=='parent') {
    if (farm===null && (target===null||access.pilot)) missing.push('לא נמצאה מדיניות מפורשת לביטול חווה.');
    else {
      // Only the billing flag is projected. Do not expose or infer a makeup balance.
      const charge=farm ?? (target==='cancelled_lesson');
      rows.push(['ביטול חווה',charge ? 'שיעור המקור מחויב' : 'שיעור המקור אינו מחויב']);
    }
  }
  return {rows,missing,updated:new Date(row.updated_at).toISOString().slice(0,10)};
}
