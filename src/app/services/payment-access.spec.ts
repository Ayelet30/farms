import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Auth } from '@angular/fire/auth';
import { signal } from '@angular/core';
import { AuthInterceptor } from '../core/http/auth.interceptor';
import { TranzilaService } from './tranzila.service';
import { OneTimePaymentComponent } from '../billing/one-time-payment/one-time-payment.component';
import { SupabaseTenantService } from './supabase-tenant.service';
import * as session from './supabaseClient.service';

describe('Payment transport and tenant access', () => {
  let http: HttpTestingController;
  let service: TranzilaService;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([AuthInterceptor])),
      provideHttpClientTesting(),
      { provide: Auth, useValue: { currentUser: { getIdToken: async () => 'test-user' } } },
    ] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(TranzilaService);
  });
  afterEach(() => http.verify());

  it('uses a distinct handshake for one-time payments and profile setup', async () => {
    for (const purpose of ['profile', 'one_time'] as const) {
      const result = purpose === 'profile' ? service.getHandshakeToken('farm_a') :
        service.getHandshakeToken('farm_a', 'one_time');
      await Promise.resolve();
      const call = http.expectOne(req => req.url === '/api/tranzilaHandshake');
      expect(call.request.params.get('tenantSchema')).toBe('farm_a');
      expect(call.request.params.get('purpose')).toBe(purpose);
      expect(call.request.headers.get('Authorization')).toBe('Bearer test-user');
      call.flush({ thtk: 'fixture', terminal_name: 'farm-terminal' });
      await result;
    }
  });

  it('sends user authentication for profile, charge and manual invoice requests only to the intended host', async () => {
    const tenantSchema = 'farm_b';
    const fields = { tenantSchema, chargeIds: ['test'], secretaryEmail: 'fixture@example.invalid' };
    const calls = [
      service.savePaymentMethod({ tenantSchema, parentUid: 'parent', token: 'fixture' }),
      service.savePaymentMethod({ tenantSchema, riderUid: 'rider', token: 'fixture', userType: 'independent_rider' }),
      service.chargeSelectedChargesForParent({ ...fields, parentUid: 'parent' }),
      service.chargeSelectedChargesForRider({ ...fields, riderUid: 'rider' }),
      service.createManualPaymentAndInvoice({ tenantSchema, parentUid: 'parent', chargeId: 'test',
        paymentMethod: 'cash', shouldCreateInvoice: true }),
      service.recordOneTimePayment({ tenantSchema, amountAgorot: 1, tx: {} }),
    ];
    await Promise.resolve();
    const requests = http.match(req => req.method === 'POST');
    expect(requests.length).toBe(calls.length);
    for (const call of requests) {
      expect(call.request.headers.get('Authorization')).toBe('Bearer test-user');
      expect(call.request.body.tenantSchema).toBe(tenantSchema);
      call.flush({ ok: true });
    }
    await Promise.all(calls);
    const external = 'https://external.invalid/chargeSelectedChargesForRider';
    TestBed.inject(HttpClient).get(external).subscribe();
    const outside = http.expectOne(external);
    expect(outside.request.headers.has('Authorization')).toBeFalse();
    outside.flush({});
  });

  it('does not initialize hosted fields when the farm denies one-time payment', async () => {
    spyOn(console, 'error');
    const view = Object.assign(Object.create(OneTimePaymentComponent.prototype), {
      tenantSchema: 'farm_a', tranzila: service, initHostedFields: jasmine.createSpy(), error: signal(''),
    });
    const result = view.ngAfterViewInit();
    await Promise.resolve();
    http.expectOne(req => req.url === '/api/tranzilaHandshake').flush({}, { status: 403, statusText: 'Forbidden' });
    await result;
    expect(view.initHostedFields).not.toHaveBeenCalled();
    expect(view.error()).toContain('מזכירות');
  });

  it('never reports a successful save or submits the charge twice after an unconfirmed record', async () => {
    const charge = jasmine.createSpy().and.callFake((args, callback) => {
      expect(args.terminal_name).toBe('farm-terminal');
      return callback(null, { transaction_response: { success: true, transaction_id: 'ref' } });
    });
    const view = Object.assign(Object.create(OneTimePaymentComponent.prototype), {
      tenantSchema: 'farm_a', thtk: 'demo', terminalName: 'farm-terminal',
      hfFields: { charge }, cu: { current: null }, busy: signal(false), error: signal(''),
      tranzila: { recordOneTimePayment: async () => { throw Error('test'); } },
      dialogRef: { close: jasmine.createSpy() },
    });
    await view.charge();
    await view.charge();
    expect(view.error()).toContain('אין לשלם שוב');
    expect(view.dialogRef.close).not.toHaveBeenCalled();
    expect(charge).toHaveBeenCalledTimes(1);
  });

  it('selects the requested role even when the same farm has several memberships', () => {
    const farm = { id: 'a', name: 'farm', schema_name: 'farm_a' };
    const memberships: session.Membership[] = [
      { tenant_id: 'a', role_in_tenant: 'parent', farm },
      { tenant_id: 'b', role_in_tenant: 'secretary', farm: null },
      { tenant_id: 'a', role_in_tenant: 'secretary', farm },
    ];
    const selected = { id: 'a', schema: 'farm_a' };
    expect(session.selectedMembership(memberships, selected, 'secretary', farm)).toBe(memberships[2]);
    expect(session.selectedMembership([], selected, 'secretary', farm)?.role_in_tenant).toBe('secretary');
    expect(session.selectedMembership([], { id: 'b', schema: 'farm_b' }, 'secretary', farm)).toBeNull();
    const service = TestBed.inject(SupabaseTenantService);
    expect(service.getSelectedMembershipSync()).toEqual(session.getSelectedMembershipSync());
  });
});
