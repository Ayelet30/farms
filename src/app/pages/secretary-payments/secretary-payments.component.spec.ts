import {SecretaryPaymentsComponent} from './secretary-payments.component';

describe('Bereshit payment documents',()=>{
  const row={id:'payment',amount:45,parent_name:'בדיקה'} as any;
  const view={id:row.id,amount:4500,version:'v1',state:'missing',reviewer:true,parts:[]} as const;
  const operation=(payload:unknown)=>(payload as {command:{op:string}}).command.op;
  const setup=()=>{
    const page=new SecretaryPaymentsComponent({} as any,{} as any);
    const api=spyOn<any>(page,'documentsRequest').and.resolveTo({review:view,invoices:[]});
    return {page,api};
  };
  it('inspection and opening the dialog cannot issue a document',async()=>{
    const {page,api}=setup();
    await page.openDocuments(row,{showModal() {}} as HTMLDialogElement);
    await page.documentsAction('ensure');
    expect(api.calls.count()).toBe(1);
    expect(operation(api.calls.mostRecent().args[0])).toBe('open');
  });
  it('binds approval to the displayed payment and version, then resets consent',async()=>{
    const {page,api}=setup();
    page.selectedPayment.set(row);
    page.currentReview.set({...view,parts:[]});
    page.confirmed=true;
    await Promise.all([page.documentsAction('ensure'),page.documentsAction('ensure')]);
    expect(api.calls.count()).toBe(1);
    expect(api.calls.first().args[0]).toEqual(jasmine.objectContaining({paymentId:row.id,
      command:jasmine.objectContaining({version:'v1',confirmed:true,op:'ensure'})}));
    expect(page.confirmed).toBeFalse();
  });
  it('a lost reply triggers only a read',async()=>{
    const {page,api}=setup();
    page.selectedPayment.set(row);
    page.currentReview.set({...view,parts:[]});
    page.confirmed=true;
    api.and.returnValues(Promise.reject(new Error()),Promise.resolve({review:{...view,state:'uncertain'}}));
    await page.documentsAction('ensure');
    expect(api.calls.allArgs().map(a=>operation(a[0]))).toEqual(['ensure','open']);
    expect(page.currentReview()?.state).toBe('uncertain');
  });
  it('blocks manual resolution without both authority and evidence',async()=>{
    const {page,api}=setup();
    page.selectedPayment.set(row);
    page.confirmed=true;
    for(const reviewer of [false,true]){
      page.currentReview.set({...view,parts:[],reviewer,state:'uncertain'});
      page.evidence=reviewer?'':'REF1';
      await page.documentsAction('clear');
    }
    expect(api).not.toHaveBeenCalled();
  });
});
