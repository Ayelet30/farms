import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { PlatformAccess, platformGuard } from '../admin/platform-access';
import { AdminBillingService } from './admin-billing';

describe('Platform billing isolation', () => {
  let access: PlatformAccess;
  let router: jasmine.SpyObj<Router>;
  beforeEach(() => {
    router = jasmine.createSpyObj('Router',['parseUrl','navigateByUrl']);
    router.parseUrl.and.returnValue({} as any);
    TestBed.configureTestingModule({providers:[{provide:Router,useValue:router}]});
    access = TestBed.inject(PlatformAccess);
  });

  const guard = () => TestBed.runInInjectionContext(() => platformGuard({} as any,{} as any));
  it('redirects a farm user with no platform session', async () => {
    expect(await guard()).not.toBe(true);
    expect(router.parseUrl).toHaveBeenCalledWith('/platform/login');
    await expectAsync(access.call('readFarmBilling',{})).toBeRejected();
  });

  it('checks the platform session with the server, never an input session or farm role',async () => {
    const state = access as any;
    state.current={session:'server-session',expiresAt:Date.now()+60000};
    const invoke = spyOn(state,'invoke').and.resolveTo({});
    expect(await guard()).toBeTrue();
    expect(invoke).toHaveBeenCalledWith('platformAdminSession',{action:'check',platformSession:'server-session'});
    await access.call('readFarmBilling',{platformSession:'forged'});
    expect(invoke).toHaveBeenCalledWith('readFarmBilling',{platformSession:'server-session'});
  });

  it('drops a late response on exit', async () => {
    const state=access as any;
    state.current={session:'platform',expiresAt:Date.now()+60000};
    let release!: () => void;
    spyOn(state,'invoke').and.callFake((name:unknown)=> name==='readFarmBilling'
      ? new Promise<void>(resolve=>release=resolve) : Promise.resolve({}));
    const old=access.call('readFarmBilling',{});
    await access.close();
    release();
    await expectAsync(old).toBeRejected();
    expect(await access.check()).toBeFalse();
  });

  it('locks immediately on a rejected grant', async () => {
    const state=access as any;
    state.current={session:'platform',expiresAt:Date.now()+60000};
    spyOn(state,'invoke').and.rejectWith({code:'functions/permission-denied'});
    expect(await access.check()).toBeFalse();
    expect(state.current).toBeUndefined();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/platform/login',{replaceUrl:true});
  });

  it('sends reads, private files and all six actions through the guarded transport',async()=>{
    const call=spyOn(access,'call').and.resolveTo({storagePath:'farm/a.pdf'});
    const service=TestBed.inject(AdminBillingService);
    await service.getFarmBillingRows();
    await service.getPayments();
    await service.getHistory('farm');
    await service.uploadReceiptFile(new File(['%PDF-1.7'],'test.pdf',{type:'application/pdf'}),'farm');
    await expectAsync(service.uploadReceiptFile(new File(['x'],'x.html',{type:'text/html'}),'farm')).toBeRejected();
    await service.upsertCustomer({});
    await service.createPaymentLink({farm_id:'farm',amount_agorot:100,description:'test',payment_type:'setup'});
    await service.markPaidManually({});
    await service.stopBilling({farm_id:'farm',stop:true});
    await service.cancelPayment('a');
    await service.resendReceipt('a');
    expect(call.calls.allArgs().map(args=>args[0])).toEqual([
      'readFarmBilling','readFarmBilling','readFarmBilling','accessFarmBillingReceipt',
      'upsertFarmBillingCustomer','createFarmBillingPaymentLink','markFarmBillingPaidManually',
      'setFarmBillingStopped','cancelFarmBillingPayment','sendFarmBillingReceipt'
    ]);
  });
});
