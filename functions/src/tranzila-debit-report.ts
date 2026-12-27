// Bereshit, card debits only. The report is a separate read-only API. It is
// never a replacement for a missing processor decision or a timed-out debit.
import fetch from 'node-fetch';

export type Reason = 'api_error'|'index_conflict'|'processor_conflict'|'amount_conflict'|
  'currency_conflict'|'type_conflict'|'authorization_conflict'|'unknown_response'|
  'amount_format'|'currency_format'|'type_format'|'envelope_format'|'missing_fields';
export type ReportStatus = 'verified'|'unavailable'|'not_unique'|'different_index'|'different_time'|
  'different_card'|'different_amount'|'different_currency'|'different_operation'|'different_code'|'different_authorization';
export type Evidence = {
  index:string; code:string; amount:number; started:number; received:number; authorization?:string;
};
type Auth = {appKey:string;timestamp:string;nonce:string;accessToken:string};

const localTime=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem',
  year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});

function sameWindow(timestamp:string,start:number,end:number){
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<start||end-start>35000)return false;
  // Report timestamps have second precision. Allow 1s clock skew at the endpoints.
  for(let second=Math.floor(start/1000)-1;second<=Math.floor(end/1000)+1;second++){
    if(localTime.format(new Date(second*1000))===timestamp)return true;
  }
  return false;
}

function scalar(value:unknown){
  return typeof value==='string'||typeof value==='number'&&Number.isSafeInteger(value)?String(value):'';
}

// /v1/transactions reports ILS in integer agorot, unlike create's NIS input.
// Do not convert an ambiguous create amount by guessing its units.
export function verifyDebitReport(data:any,token:string,e:Evidence):ReportStatus{
  if(!Array.isArray(data?.transactions)||data.transactions.length!==1||
      scalar(data.rows)!=='1'||scalar(data.total)!=='1'||data.error||data.error_code)return 'not_unique';
  const row=data.transactions[0];
  if(!/^[1-9]\d{0,10}$/.test(e.index)||scalar(row?.index)!==e.index)return 'different_index';
  if(!token || row.credit_card_token!==token)return 'different_card';
  if(!sameWindow(row.transaction_date+' '+row.transaction_time,e.started,e.received))return 'different_time';
  if(!Number.isSafeInteger(e.amount)||e.amount<=0||scalar(row.amount)!==String(e.amount))return 'different_amount';
  if(scalar(row.currency)!=='1')return 'different_currency';
  if(row.txn_type!=='DEBIT'||row.tranmode!=='A'||scalar(row.transtatus)!=='0')return 'different_operation';
  if(!/^\d{3}$/.test(e.code)||row.processor_response_code!==e.code)return 'different_code';
  const auth=scalar(row.authorization_number);
  if(e.code==='000' ? (!/^\d{1,12}$/.test(auth)||/^0+$/.test(auth)||
      (e.authorization!=null&&Number(e.authorization)!==Number(auth))) : !/^0+$/.test(auth))
    return 'different_authorization';
  return 'verified';
}

export async function readDebitReport(terminal:string,token:string,e:Evidence,auth:Auth,
    request:typeof fetch=fetch):Promise<ReportStatus>{
  if(!terminal||!token||!/^[1-9]\d{0,10}$/.test(e.index))return 'unavailable';
  try{
    const r=await request('https://api.tranzila.com/v1/transactions',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(5500),
      headers:{'Content-Type':'application/json','X-tranzila-api-app-key':auth.appKey,
        'X-tranzila-api-request-time':auth.timestamp,'X-tranzila-api-nonce':auth.nonce,
        'X-tranzila-api-access-token':auth.accessToken},
      body:JSON.stringify({terminal_name:terminal,transaction_index:Number(e.index)})
    });
    return r.ok ? verifyDebitReport(await r.json(),token,e) : 'unavailable';
  }catch{return 'unavailable';}
}
