export const screens = ['children', 'parents', 'schedule', 'billing', 'home','instructors','independent-riders','horses','arenas','rider-services','regulations','intakes','appointment','messages','rider-service-tasks','rider-billing','claims','waitlist','parent-offers','monthly-summary','requests','payments','settings'] as const;
export type Screen = typeof screens[number];
export interface Context {
  screen: Screen;
  focus?:{instructorUid:string}|{chargeId:string}|{fund:'CLALIT'|'MACCABI'|'MEUHEDET';lessonId:string;childId:string;date:string};
  childId: string | null;
  parentUid: string | null;
  from: string | null;
  to: string | null;
}

export interface Destination {
  screen:Screen;
  childId?:string;
  parentUid?:string;
  lessonId?:string;
  date?:string;
}
export interface Answer {
  category?:string;
  requestId: string;
  conversationId: string;
  answer: string;
  verifiedFacts: {label:string; value:string}[];
  financialBreakdown: {label:string; amountAgorot:number}[];
  tables: {columns:string[]; rows:string[][]}[];
  sourceReferences: string[];
  navigationLinks: Screen[];
  warnings: string[];
  missingInformation: string[];
  suggestedQuestions: string[];
  actions?:{label:string;ref:string;choice:boolean}[];
  destination?:Destination;
  dataAsOf: string;
}

export class Rejected extends Error {
  constructor(public status = 403) { super('Request rejected'); }
}
export function check(ok: unknown, status = 403): asserts ok {
  if (!ok) throw new Rejected(status);
}
export function exact<K extends string>(value: unknown, keys: K[]): value is Record<K, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value,k));
}
export function uuid(id: unknown): id is string {
  return typeof id === 'string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id);
}
function day(date: unknown) {
  return date === null || (typeof date === 'string' && /^20\d\d-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date);
}
export function validateContext(c: unknown): asserts c is Context {
  const hasFocus=!!c&&typeof c==='object'&&Object.hasOwn(c,'focus');
  check(exact<keyof Context>(c,['screen','childId','parentUid','from','to',...(hasFocus?['focus' as const]:[])]) &&
    screens.some(s => s === c.screen) &&
    (c.childId === null || c.screen === 'children' && uuid(c.childId)) &&
    (c.parentUid === null || c.screen === 'parents' && typeof c.parentUid === 'string' &&
      /^[a-zA-Z0-9_-]{1,128}$/.test(c.parentUid)) &&
    day(c.from) && day(c.to) && (!c.from || !c.to || String(c.from) <= String(c.to)),400);
  if(hasFocus){
    const f=c.focus;
    check(c.screen==='instructors'&&exact(f,['instructorUid'])&&typeof f.instructorUid==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(f.instructorUid)||
      c.screen==='billing'&&exact(f,['chargeId'])&&uuid(f.chargeId)||
      c.screen==='claims'&&exact(f,['fund','lessonId','childId','date'])&&uuid(f.lessonId)&&uuid(f.childId)&&
      typeof f.fund==='string'&&['CLALIT','MACCABI','MEUHEDET'].includes(f.fund)&&f.date!==null&&day(f.date),400);
  }
}

export const tools = ['searchSystemDocumentation','getFarmSettings','searchChildrenAndParents','getChildLessonHistory','getParentBillingSummary','explainParentCharge','getReferralStatus','getChildMakeupCandidates','explainClaimFailure','getInstructorPayrollBreakdown'] as const;
export type Tool = typeof tools[number];
export type Usage = { reads:number; calls:number; tools:number; cached?:number; input:number; output:number };
