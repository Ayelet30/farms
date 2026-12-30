import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ClaimsPageComponent } from './claims-page.component';
import { SupabaseTenantService } from '../../services/supabase-tenant.service';
import {
  collectJobStates, correctionFields, JobState, reportingStage, resumeFields,
} from '../../../../functions/src/automation/clalit-stage';

describe('ClaimsPageComponent', () => {
  let cmp: ClaimsPageComponent;
  let fixture: ComponentFixture<ClaimsPageComponent>;
  const date = '2026-12-05';
  const lesson = { lesson_id: 'lesson', occur_date: date, child_id: 'a' };

  function row(child: string, fields = {}, job?: JobState) {
    const item = cmp['mapLessonRow']({
      ...lesson, child_id: child, child_name: child, attendance_status: 'present',
      child_id_number: '123', chargeable: true, ...fields,
    });
    cmp['applyStage'](item, job);
    return item;
  }

  beforeEach(async () => {
    spyOn(ClaimsPageComponent.prototype, 'ngAfterViewInit').and.resolveTo();
    await TestBed.configureTestingModule({
      imports: [ClaimsPageComponent],
      providers: [provideNoopAnimations(), { provide: SupabaseTenantService, useValue: {} }],
    }).compileComponents();
    fixture = TestBed.createComponent(ClaimsPageComponent);
    cmp = fixture.componentInstance;
    cmp.filters.reportMonth = date.slice(0, 7);
  });

  it('keeps children in a group lesson separate and removes hidden selections', () => {
    const [first, second] = cmp.lessons = [row('a'), row('b')];
    cmp.applyFilters();
    cmp.toggleRow(first, true);
    expect(cmp.isSelected(second)).toBeFalse();
    cmp.masterToggle(true);
    expect(cmp.selectedCount).toBe(2);
    cmp.filters.childText = 'b';
    cmp.applyFilters();
    expect(cmp.selectedRows).toEqual([second]);
  });

  it('allows editing a manual report without sending mixed selections', async () => {
    const manual = row('b', correctionFields('manual', '', 'user', 'revision', date));
    cmp.lessons = [row('a'), manual];
    cmp.applyFilters();
    cmp.selectAllFiltered();
    expect(cmp.selectedCount).toBe(2);
    expect(cmp.canEdit(manual)).toBeTrue();
    expect(cmp.canSendSelection).toBeFalse();
    const call = spyOn(window, 'fetch');
    await cmp.reportSelectedToFundingSource();
    expect(call).not.toHaveBeenCalled();
    cmp.selectAllFiltered(true);
    expect(cmp.selectedCount).toBe(1);
    cmp.setReportFilter('MANUAL');
    expect(cmp.dataSource.data).toEqual([manual]);
  });

  it('keeps the Clalit selection and blocks offline, outdated and wrong-provider agents', async () => {
    cmp.agentInstalled = false;
    cmp.lessons = [row('a')];
    cmp.applyFilters();
    cmp.selectAllFiltered(true);
    fixture.detectChanges();
    const send: HTMLButtonElement = fixture.nativeElement.querySelector('.selection .send');
    expect(send.disabled).toBeFalse();
    expect(send.textContent).toContain('תור הדיווח של כללית');
    const enqueue = spyOn<any>(cmp, 'reportToClalitAutomation').and.resolveTo();
    spyOn(window, 'confirm').and.returnValue(true);
    const request = spyOn(window, 'fetch').and.rejectWith(new Error('Offline'));
    send.click();
    await fixture.whenStable();
    expect(cmp.sendConnectionError).toContain('להפעיל');
    const health = { ok: true, app: 'moach-maccabi-agent' };
    request.and.resolveTo(Response.json(health));
    await cmp.reportSelectedToFundingSource();
    expect(cmp.sendConnectionError).toContain('לעדכן');
    request.and.resolveTo(Response.json({ ...health, routingTickets: { MACCABI: 'other', CLALIT: null } }));
    await cmp.reportSelectedToFundingSource();
    expect(enqueue).not.toHaveBeenCalled();
    expect(cmp.selectedCount).toBe(1);
    expect(cmp.activeAgentReady).toBeFalse();
    fixture.detectChanges();
    const warning = fixture.nativeElement.querySelector('.selection [role="alert"]');
    expect(warning.textContent).toContain('לא נוספה לתור');
    expect(warning.textContent).toContain('כללית');
    request.and.resolveTo(Response.json({ ...health, routingTickets: { CLALIT: 'local' } }));
    await cmp.reportSelectedToFundingSource();
    expect(enqueue).toHaveBeenCalledOnceWith('local');
    expect(cmp.activeAgentReady).toBeTrue();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.selection [role="alert"]')).toBeNull();
  });

  it('rechecks localhost and queues Maccabi reports with the correct ticket after reconnecting', async () => {
    cmp.activeTab = 'MACCABI';
    spyOn<any>(cmp, 'maccabiToken').and.resolveTo('mock-token');
    const tenant = TestBed.inject(SupabaseTenantService);
    Object.assign(tenant, { requireTenant: () => ({ schema: 'farm' }) });
    const request = spyOn(window, 'fetch').and.rejectWith(new Error('Local agent offline'));
    await cmp.checkHealthAgent();
    expect(cmp.agentInstalled).toBeFalse();
    request.calls.reset();
    spyOn(window, 'confirm').and.returnValue(true);
    spyOn(cmp, 'reloadCurrentTab').and.resolveTo();
    cmp.lessons = [row('a', { can_select_claim: true })];
    cmp.applyFilters();
    cmp.selectAllFiltered(true);
    fixture.detectChanges();
    request.and.returnValues(
      Promise.resolve(Response.json({ ok: true, app: 'moach-maccabi-agent',
        routingTickets: { CLALIT: 'other', MACCABI: 'local' } })),
      Promise.resolve(Response.json({ ok: true, jobId: 'queued' }))
    );
    await cmp.reportSelectedToFundingSource();
    expect(request.calls.count()).toBe(2);
    expect(request.calls.first().args[0]).toBe('http://127.0.0.1:38473/health');
    expect(JSON.parse(String(request.calls.mostRecent().args[1]?.body)).routingTicket).toBe('local');
    expect(request).toHaveBeenCalledWith('/api/createMaccabiAutomationJob',
      jasmine.objectContaining({ method: 'POST', headers: jasmine.objectContaining({ Authorization: 'Bearer mock-token' }) }));
    expect(cmp.notice).toContain('נוספו לתור הדיווח של מכבי');
    expect(cmp.selectedCount).toBe(0);
  });

  it('preserves previous receipts but ignores them after a correction', () => {
    const key = row('a').id;
    const revisions = new Map([[key, 'revision']]);
    const states = new Map<string, JobState>();
    const job = {
      id: 'old', status: 'done', payload: { lessons: [lesson] },
      result: { checkpoints: { [key]: { phase: 'payment_sent', claimNumber: '111' } } },
    };
    collectJobStates([job], revisions, states);
    expect(states.size).toBe(0);
    const reset = row('a', correctionFields('reset', '111', 'user', 'revision', date), states.get(key));
    expect(reset.claimOpened).toBeFalse();
    expect(cmp.isRowSelectable(reset)).toBeTrue();
    const current = { ...lesson, reporting_revision: 'revision' };
    collectJobStates([{ ...job, payload: { lessons: [current] } }], revisions, states);
    expect(row('a', {}, states.get(key)).displayStatus).toBe('DONE');
  });

  it('prepares an opened claim for submission and requires its number', () => {
    const fields = correctionFields('opened', '00123', 'user', 'revision', date);
    expect(reportingStage(fields).blocked).toBeFalse();
    expect(resumeFields(fields.clalit_claim_number).claim_number).toBe('00123');
    expect(resumeFields(null).claim_phase).toBe('not_started');
    const missing = row('a', { claim_opened: true });
    expect(cmp.isRowSelectable(missing)).toBeFalse();
    expect(cmp.canEdit(missing)).toBeTrue();
  });

  it('prevents edits during a job, after approval and outside Clalit', () => {
    const pending = row('a', {}, { jobId: 'job', status: 'running', phase: null, note: null, number: null, missingInvoice: false });
    expect(cmp.canEdit(pending)).toBeFalse();
    expect(cmp.isRowSelectable(pending)).toBeFalse();
    expect(cmp.canEdit(row('a', { claim_status: 'APPROVED' }))).toBeFalse();
    cmp.activeTab = 'MACCABI';
    expect(cmp.canEdit(row('a'))).toBeFalse();
    cmp.activeTab = 'MEUHEDET';
    expect(cmp.canEdit(row('a'))).toBeFalse();
  });

  it('opens a local bulk editor and checks individual numbers on mobile and desktop', async () => {
    const host: HTMLElement = fixture.nativeElement;
    cmp.lessons = [row('a'), row('b')];
    cmp.applyFilters();
    fixture.detectChanges();
    await fixture.whenStable();
    const fetch = spyOn(window, 'fetch');
    for (const width of [375, 1280]) {
      host.style.width = width + 'px';
      fixture.detectChanges();
      const page = host.querySelector<HTMLElement>('.claims')!;
      expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth + 1);
      expect(host.querySelectorAll('.btn.edit').length).toBe(2);
    }
    cmp.openEditor(cmp.lessons);
    cmp.action = 'opened';
    fixture.detectChanges();
    expect(host.querySelectorAll('.review input').length).toBe(2);
    expect(cmp.correctionError).toBeTruthy();
    cmp.drafts.forEach(item => item.number = '123');
    expect(cmp.correctionError).toBeTruthy();
    cmp.drafts[1].number = '456';
    expect(cmp.correctionError).toBe('');
    cmp.editor.nativeElement.close();
    expect(fetch).not.toHaveBeenCalled();
  });
});
