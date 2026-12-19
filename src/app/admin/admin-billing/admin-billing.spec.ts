import { TestBed } from '@angular/core/testing';
import { AdminBillingComponent } from './admin-billing';
import { AdminBillingService } from '../../services/admin-billing';
import { PlatformAccess } from '../platform-access';

describe('AdminBillingComponent', () => {
  it('does not expose public receipt URLs and clears state on exit', async () => {
    const close=jasmine.createSpy('close');
    await TestBed.configureTestingModule({
      imports:[AdminBillingComponent],
      providers:[
        {provide:PlatformAccess,useValue:{close}},
        {provide:AdminBillingService,useValue:{
          getPayments:async()=>[{receipt_url:'farm/item.pdf',id:'payment'}],
          getFarmBillingRows:async()=>[{farm_name:'Example',setup_receipt_url:'farm/item.pdf'}],
        }},
      ],
    }).compileComponents();
    const fixture=TestBed.createComponent(AdminBillingComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('a[href]').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('button.receipt-link').length).toBe(2);
    fixture.destroy();
    expect(close).toHaveBeenCalled();
    expect(fixture.componentInstance.payments()).toEqual([]);
    expect(fixture.componentInstance.farmRows()).toEqual([]);
  });
});
