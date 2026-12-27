// Only Bereshit parent documents. No debit, refund or cancellation API belongs here.
type Db = {rpc: (fn:string, args:Record<string,unknown>)=>PromiseLike<{data:any;error:any}>};
type Line = {child:string|null;amount:number;kind:string;label:string;name:string;owner:string;valid:boolean};
type Doc = {hasFile:boolean;id:string;child:string;payment:string;amount:number;document:string;number:string;
  key?:string;url?:string;path?:string;bucket?:string;parent:string;charge:string;status:string};
type Slot = {charge_id:string;parent_uid:string;payment_id:string;child_id:string;slot_id:string;agorot:number;state:string;
  terminal:string;document_id:string;document_number:string;retrieval_key:string;sent_at:string};
export type InvoiceInput = {
  id:string;parent:string;charge:string;day:string;amount:number;currency:string;gross:number;
  method:string;paymentKind:string;profile:string|null;note:string;chargeStatus:string;status:string;
  legacy:boolean;reviewer:boolean;version:string;lines:Line[];docs:Doc[];slots:Slot[];
  payments:{id:string;amount:number;parent:string;method:string}[];
};
export type Part={child:string;amount:number;name:string};
type State='complete'|'missing'|'partial'|'uncertain'|'file'|'mismatch'|'allocation';
export type Review={id:string;state:State;version:string;reviewer:boolean;parts:Part[];child?:string;
  amount:number;reason?:string;available?:boolean};
export type Receipt={document:string;number:string;key?:string;amount:number};
export type Instruction={op:'ensure'|'restore'|'link'|'clear'|'allocate'|'open';
  version?:string;confirmed?:boolean;evidence?:string;document?:string;number?:string;date?:string;child?:string};
export type Provider={
  terminal:string;
  create:(part:Part,slot:string)=>Promise<Receipt>;
  verify:(part:Part,command:Instruction)=>Promise<Receipt>;
  archive:(part:Part,receipt:Receipt)=>Promise<{bucket:string;path:string;url:string}>;
};

function exact(n:number) {
  if(!Number.isSafeInteger(n)) throw new Error('Invalid agorot');
  return n;
}

// Largest remainder in integer agorot. Only propose a split, never infer consent.
export function splitAgorot(parts:Part[],amount:number):Part[]{
  const total=BigInt(exact(parts.reduce((n,p)=>n+exact(p.amount),0)));
  if(amount<=0 || total<BigInt(exact(amount)) || parts.some(p=>p.amount<=0)) throw new Error('Invalid allocation');
  const scaled=parts.map(p=>{
    const n=BigInt(p.amount)*BigInt(amount);
    return {...p,amount:Number(n/total),remainder:n%total};
  }).sort((a,b)=>a.remainder===b.remainder?a.child.localeCompare(b.child):a.remainder>b.remainder?-1:1);
  const cents=amount-scaled.reduce((n,p)=>n+p.amount,0);
  return scaled.map(({child,name,amount},i)=>({child,name,amount:amount+Number(i<cents)}))
    .filter(p=>p.amount>0).sort((a,b)=>a.child.localeCompare(b.child));
}

const documents=(s:InvoiceInput)=>s.docs.filter(d=>d.payment===s.id);
const slots=(s:InvoiceInput)=>s.slots.filter(j=>j.payment_id===s.id);
const usable=(d:Doc)=>!!(d.hasFile && d.bucket && d.path && d.url);
export function reviewInvoice(s:InvoiceInput):Review{
  const result:Review={id:s.id,version:s.version,amount:s.amount,reviewer:s.reviewer,state:'mismatch',parts:[]};
  const stop=(reason:string):Review=>({...result,state:'mismatch',reason});
  try {
    if(!s.charge || !s.parent || !s.day || s.currency!=='ILS' || exact(s.amount)<=0 || exact(s.gross)<=0 ||
       !['credit_card','cash','check','bank_transfer'].includes(s.method) ||
       ['cancelled','canceled','refunded','void'].includes(s.chargeStatus)) return stop('פרטי התשלום או החיוב אינם מלאים');
    const children=new Map<string,Part>();
    let gross=0,net=0,unassigned=0;
    for(const line of s.lines){
      const value=exact(line.amount);
      if(!line.valid || line.owner!==s.parent || (line.child && !line.name) ||
          (value<0 && !['discount','prior_month_lesson_credit','parent_credit'].includes(line.kind)))
        return stop('יש לאמת את שיוך השורות ואת מקור הקיזוז');
      if(line.kind!=='parent_credit') gross+=value;
      net+=value;
      if(!line.child){
        if(value>0) return stop('חסר שיוך חיוב לילד');
        unassigned+=value;
        continue;
      }
      const item=children.get(line.child)??{child:line.child,name:line.name,amount:0};
      item.amount+=value;
      children.set(line.child,item);
    }
    if(exact(gross)!==s.gross || exact(net)<s.amount || !s.payments?.some(p=>p.id===s.id && p.amount===s.amount) ||
       s.payments.some(p=>p.parent!==s.parent || exact(p.amount)<=0 || /refund|^credit$|void|cancel/i.test(p.method)) ||
       exact(s.payments.reduce((n,p)=>n+p.amount,0))>net) return stop('יש לבדוק את סכום החיוב, הזיכויים והתשלומים');
    for(const d of s.docs){
      if(!d.document || !d.child || d.parent!==s.parent || d.charge!==s.charge || d.status!=='ready' ||
          !s.payments.some(p=>p.id===d.payment) || !children.has(d.child) || exact(d.amount)<=0 ||
          s.docs.some(x=>x!==d && (x.document===d.document || (x.payment===d.payment && x.child===d.child))))
        return stop('נדרש בירור מסמך קיים או מסמך זיכוי');
    }
    if(s.slots.some(j=>j.charge_id!==s.charge || j.parent_uid!==s.parent || !s.payments.some(p=>p.id===j.payment_id) ||
        j.state==='mismatch'))return stop('מזהה המסמך או הסכום שדווח מהספק דורש בדיקה');
    const local=documents(s),jobs=slots(s);
    const remaining=new Map([...children].map(([id,p])=>[id,{...p}]));
    // Previously allocated amounts must never become available to a second payment.
    for(const other of s.payments.filter(p=>p.id!==s.id)){
      const used=new Map<string,number>();
      for(const d of s.docs.filter(d=>d.payment===other.id))used.set(d.child,d.amount);
      for(const j of s.slots.filter(j=>j.payment_id===other.id)){
        if(used.has(j.child_id) && used.get(j.child_id)!==j.agorot) return stop('מסמך קודם בסכום אחר');
        used.set(j.child_id,exact(j.agorot));
      }
      if([...used.values()].reduce((n,x)=>n+x,0)>other.amount) return stop('סכום מסמכים קודמים גבוה מהתשלום');
      for(const [id,value] of used){
        const p=remaining.get(id);
        if(!p || p.amount<value) return stop('שיוך תשלום קודם אינו תואם');
        p.amount-=value;
      }
    }
    for(const [id,p] of remaining) if(p.amount<0){
      if(!s.lines.some(l=>l.child===id && l.kind==='prior_month_lesson_credit'))return stop('קיזוז בין ילדים דורש בירור');
      unassigned+=p.amount;
    }
    const positive=[...remaining.values()].filter(p=>p.amount>0);
    if(unassigned){
      if(positive.length!==1)return stop('אין יעד יחיד לקיזוז המשפחתי');
      positive[0].amount+=unassigned;
    }
    const fixed=new Map<string,number>(local.map(d=>[d.child,d.amount]));
    for(const j of jobs){
      const d=local.find(x=>x.child===j.child_id);
      if((j.state==='ready')!==!!d || (d && (d.document!==j.document_id || d.amount!==j.agorot)))
        return stop('המסמך השמור אינו תואם לניסיון ההפקה');
      fixed.set(j.child_id,exact(j.agorot));
    }
    for(const [id,amount] of fixed){
      if(amount<=0 || amount>(remaining.get(id)?.amount??0))return stop('סכום מסמך חורג מחלקו של הילד');
    }
    const due=s.amount-[...fixed.values()].reduce((n,v)=>n+v,0);
    const free=positive.filter(p=>!fixed.has(p.child));
    const available=free.reduce((n,p)=>n+p.amount,0);
    if(due<0 || due>available || (jobs.some(j=>j.state!=='ready') && due))return stop('סכום המסמכים אינו תואם לתשלום');
    result.parts=[...[...fixed].map(([id,amount])=>({...children.get(id)!,amount})),
      ...(due ? splitAgorot(free,due) : [])].sort((a,b)=>a.child.localeCompare(b.child));
    if(result.parts.reduce((n,x)=>n+x.amount,0)!==s.amount)return stop('יש לבדוק את החלוקה באגורות');
    if(due && due<available && free.length>1)return {...result,state:'allocation'};
    const sending=jobs.find(j=>j.state==='sending');
    if(sending)return {...result,state:'uncertain',child:sending.child_id,
      available:Date.now()-Date.parse(sending.sent_at)>=600000};
    const file=jobs.find(j=>j.state==='issued')?.child_id??local.find(d=>!usable(d))?.child;
    if(file)return {...result,state:'file',child:file};
    const missing=result.parts.filter(p=>!local.some(d=>d.child===p.child));
    if(!missing.length)return {...result,state:'complete'};
    const unverified=missing.find(p=>!jobs.some(j=>j.child_id===p.child && j.state==='cleared'));
    if(unverified && (s.legacy || (!jobs.length && ['generating','failed','ready'].includes(s.status))))
      return {...result,state:'uncertain',child:unverified.child,available:true};
    return {...result,state:local.length?'partial':'missing',child:missing[0].child};
  }catch{return stop('נתוני סכום או שיוך חסרים');}
}

export async function invoiceInputs(db:Db,actor:string,ids:string[]):Promise<InvoiceInput[]>{
  if(!actor || !Array.isArray(ids) || !ids.length || ids.length>50 ||
      ids.some(id=>typeof id!=='string'||!/^[a-f0-9-]{36}$/i.test(id)))throw new Error('Invalid invoice scope');
  const {data,error}=await db.rpc('invoice_context',{p_actor:actor,p_ids:ids});
  if(error || !Array.isArray(data) || data.length!==ids.length)throw new Error('Invoice access denied');
  return data;
}

function validate(receipt:Receipt,part:Part){
  if(!/^[1-9]\d{0,17}$/.test(receipt.document) || receipt.amount!==part.amount)
    throw new Error('Unconfirmed document');
}

// Each RPC commits independently. A lost reply to any write stops the worker.
// A sending slot is NEVER reclaimed on timeout.
export async function processInvoice(db:Db,actor:string,id:string,cmd:Instruction,
    factory:(input:InvoiceInput)=>Promise<Provider>){
  const read=async()=>(await invoiceInputs(db,actor,[id]))[0];
  let input=await read(), review=reviewInvoice(input),created=0;
  const refresh=async()=>{input=await read(); review=reviewInvoice(input);};
  const result=()=>({review,input,created});
  if(cmd.op==='open')return result();
  if(cmd.version!==undefined && cmd.version!==review.version)throw new Error('Invoice state changed');
  if(cmd.op==='ensure' && !['missing','partial'].includes(review.state))return result();
  const manual=['link','clear','allocate'].includes(cmd.op);
  if(manual && (!review.reviewer || cmd.confirmed!==true || !cmd.evidence ||
      !/^[A-Za-z0-9][A-Za-z0-9./_-]{2,47}$/.test(cmd.evidence) || /[0-9]{12}/.test(cmd.evidence) ||
      !cmd.version || (cmd.op==='allocate' ? review.state!=='allocation' :
        review.state!=='uncertain' || !review.available || cmd.child!==review.child)))throw new Error('Review required');
  if(cmd.op==='restore' && !(review.state==='file' && cmd.child===review.child ||
      review.state==='complete' && documents(input).some(d=>d.child===cmd.child)))throw new Error('No receipt');
  if(!manual && !['ensure','restore'].includes(cmd.op))throw new Error('Invalid command');
  const provider=await factory(input);
  const write=async(op:string,part:Part,data:Record<string,unknown>)=>{
    const r=await db.rpc('invoice_transition',{p_actor:actor,p_payment:id,p_version:input.version,
      p_op:op,p_child:part.child,p_data:{...data,terminal:provider.terminal}});
    if(r.error || !r.data?.slot || r.data.action!==op)throw new Error('Invoice transition stopped');
    return r.data;
  };
  const archive=async(part:Part)=>{
    const slot=slots(input).find(j=>j.child_id===part.child);
    const saved=documents(input).find(d=>d.child===part.child);
    if(slot && slot.terminal!==provider.terminal)throw new Error('Terminal changed');
    const receipt:Receipt={document:slot?.document_id??saved?.document??'',number:slot?.document_number??saved?.number??'',
      key:slot?.retrieval_key??saved?.key,amount:slot?.agorot??saved?.amount??0};
    validate(receipt,part);
    const pdf=await provider.archive(part,receipt);
    await write('archive',part,{...receipt,...pdf});
    await refresh();
  };
  if(manual){
    const part=review.parts.find(p=>cmd.op==='allocate'?!documents(input).some(d=>d.child===p.child):p.child===cmd.child);
    if(!part)throw new Error('No matching child');
    let receipt:Receipt|undefined;
    if(cmd.op==='link'){ receipt=await provider.verify(part,cmd);validate(receipt,part); }
    await write(cmd.op,part,{parts:review.parts,evidence:cmd.evidence,confirmed:true,...receipt});
    await refresh();
    if(receipt && review.state==='file' && review.child===part.child)await archive(part);
    return result();
  }
  if(cmd.op==='restore'){
    const part=review.parts.find(p=>p.child===cmd.child);
    if(!part)throw new Error('Missing document');
    await archive(part);
    return result();
  }
  const approved=JSON.stringify(review.parts);
  while(['missing','partial'].includes(review.state) && JSON.stringify(review.parts)===approved){
    const part=review.parts.find(p=>p.child===review.child);
    if(!part || created>=review.parts.length)throw new Error('Invalid invoice plan');
    const job=await write('claim',part,{parts:review.parts});
    if(!job.attempt)throw new Error('No reservation');
    const receipt=await provider.create(part,job.slot);
    if(!/^[1-9]\d{0,17}$/.test(receipt.document))throw new Error('Missing document ID');
    await write('issued',part,{...receipt,attempt:job.attempt});
    created++;
    await refresh();
    if(review.state!=='file'||review.child!==part.child)break;
    await archive(part);
  }
  return result();
}
