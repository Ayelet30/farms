import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ClaimsPageComponent } from '../claims-page/claims-page.component';
import { SupabaseTenantService } from '../../services/supabase-tenant.service';
import { SecretaryPaymentsComponent } from '../secretary-payments/secretary-payments.component';

@Component({ template: '' })
class ParentRouteStub {}

describe('Secretary navigation', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        provideRouter([
          { path: 'secretary/claims', component: ClaimsPageComponent },
          { path: 'secretary/payments', component: SecretaryPaymentsComponent },
          { path: 'secretary/parents', component: ParentRouteStub },
        ]),
        { provide: SupabaseTenantService, useValue: {} },
      ],
    });
    spyOn<any>(SecretaryPaymentsComponent.prototype, 'loadPage').and.resolveTo();
  });

  it('keeps the original parent after a search change and returns to that card', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/secretary/payments?parentUid=parent-1', SecretaryPaymentsComponent);
    expect(page.searchTerm()).toBe('parent-1');
    page.searchTerm.set('another parent');
    harness.detectChanges();
    const link = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('.back-to-parent')!;
    expect(link.textContent).toContain('חזרה לכרטיס ההורה');
    link.click();
    await harness.fixture.whenStable();
    const router = TestBed.inject(Router);
    expect(router.url.split('?')[0]).toBe('/secretary/parents');
    expect(router.parseUrl(router.url).queryParams).toEqual({ parentUid: 'parent-1', openDrawer: 'true' });
  });

  it('hides the link on direct visits to payments', async () => {
    const harness = await RouterTestingHarness.create('/secretary/payments');
    expect(harness.routeNativeElement!.querySelector('.back-to-parent')).toBeNull();
  });

  it('opens the selected fund and month with only outstanding claims', async () => {
    spyOn(ClaimsPageComponent.prototype, 'ngAfterViewInit').and.resolveTo();
    const harness = await RouterTestingHarness.create();
    await TestBed.inject(Router).navigateByUrl('/secretary/claims', {
      state: { dashboardClaims: { provider: 'MACCABI', month: '2025-08' } },
    });
    harness.detectChanges();
    const page = harness.routeDebugElement!.componentInstance as ClaimsPageComponent;
    expect(page.activeTab).toBe('MACCABI');
    expect(page.filters.reportMonth).toBe('2025-08');
    expect(page.filters.reportState).toBe('OUTSTANDING');
  });
});
