import {TestBed} from '@angular/core/testing';
import {AssistantService} from './assistant.service';
import {AssistantPanel} from './panel';

describe('Secretary site pilot',()=>{
  async function setup(){
    const verify=spyOn(TestBed.inject(AssistantService),'checkSite').and.callThrough();
    const fixture=TestBed.createComponent(AssistantPanel);
    const panel=fixture.componentInstance;
    const credentials=jasmine.createSpy().and.resolveTo({idToken:'synthetic',tenantToken:'synthetic',anonKey:'synthetic-public'});
    fixture.componentRef.setInput('session',{site:true,scope:'synthetic',credentials});
    fixture.componentRef.setInput('context',{screen:'billing',childId:null,parentUid:null,
      focus:{chargeId:'synthetic-id'},from:'2026-12-01',to:'2026-12-31'});
    fixture.detectChanges();
    expect(panel.enabled()).toBeFalse();
    expect(verify).toHaveBeenCalledTimes(1);
    await verify.calls.first().returnValue.catch(()=>undefined);
    await fixture.whenStable();
    fixture.detectChanges();
    if(panel.enabled()){
      expect(fixture.nativeElement.querySelector('.ai-launch').textContent).toContain('בטא');
      panel.toggle();
    }
    fixture.detectChanges();
    return {fixture,panel,credentials};
  }
  it('checks access first and omits card IDs and private history',async()=>{
    const fetchSpy=spyOn(window,'fetch').and.returnValues(Promise.resolve(Response.json({enabled:true,expiresMs:Date.now()+600000})),Promise.resolve(Response.json({answer:'אושר',conversationId:'test',
      navigationLinks:[],verifiedFacts:[],tables:[],financialBreakdown:[],warnings:[],sourceReferences:[],missingInformation:[]})));
    const {panel,fixture,credentials}=await setup();
    expect(fixture.nativeElement.textContent).toContain('Smart AI');
    expect(fixture.nativeElement.textContent).toContain('העוזר החכם שלך');
    expect(fixture.nativeElement.textContent).toContain('פירוט חיוב');
    expect(credentials).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetchSpy.calls.first().args[1]?.body))).toEqual({probe:true,tenantToken:'synthetic'});
    expect(new Headers(fetchSpy.calls.first().args[1]?.headers).get('X-Site-Anon')).toBe('synthetic-public');
    await panel.send('synthetic question');
    await fixture.whenStable();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const [url,opts]=fetchSpy.calls.mostRecent().args;
    expect(url).toBe('/assistant');
    expect(JSON.parse(String(opts?.body)).context).toEqual({screen:'billing',from:null,to:null,childId:null,parentUid:null});
    expect(panel.entries()[0]?.r?.answer).toBe('אושר');
    expect(JSON.stringify(panel.entries())).not.toContain('synthetic question');
    panel.draft='private';panel.rate('test','helpful');
    panel.toggle();
    expect(panel.entries()).toEqual([]);
    expect(panel.feedback()).toEqual({});
    expect(panel.draft).toBe('');
    fixture.destroy();
  });
  it('keeps the launcher absent for an unauthorized secretary',async()=>{
    spyOn(window,'fetch').and.resolveTo(new Response(null,{status:403}));
    const {panel,fixture}=await setup();
    expect(panel.enabled()).toBeFalse();
    expect(fixture.nativeElement.querySelector('.ai-launch')).toBeNull();
    fixture.destroy();
  });
  it('clears a denied request and invalidates state on context or account change',async()=>{
    spyOn(window,'fetch').and.returnValues(Promise.resolve(Response.json({enabled:true,expiresMs:Date.now()+600000})),
      Promise.resolve(new Response(null,{status:403})));
    const {panel,fixture}=await setup();
    await panel.send('synthetic');
    await fixture.whenStable();
    expect(panel.entries()).toEqual([]);
    expect(panel.error()).toContain('הפיילוט אינו זמין');
    panel.draft='private';
    fixture.componentRef.setInput('context',{screen:'parents',parentUid:'test'});
    fixture.detectChanges();
    expect(panel.draft).toBe('');
    fixture.componentRef.setInput('session',null);
    fixture.detectChanges();
    expect(panel.open()).toBeFalse();
    expect(panel.enabled()).toBeFalse();
    fixture.destroy();
  });
});
