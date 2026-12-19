import { Injectable } from '@angular/core';
import { PlatformAccess } from '../admin/platform-access';

export type BillingPaymentType = 'setup' | 'monthly' | 'one_time' | 'credit';

@Injectable({ providedIn: 'root' })
export class AdminBillingService {
  constructor(private access: PlatformAccess) {}

  getFarmBillingRows() {
    return this.access.call<any[]>('readFarmBilling',{action:'dashboard'});
  }

  getPayments(filters: {farmId?:string; status?:string; type?:string; month?:string} = {}) {
    return this.access.call<any[]>('readFarmBilling',{...filters,action:'payments'});
  }

  getHistory(farmId: string) {
    return this.access.call<any[]>('readFarmBilling',{action:'history',farmId});
  }

  async uploadReceiptFile(file: File, farmId: string) {
    if (!file.size || file.size > 4*1024*1024 || file.type !== 'application/pdf') {
      throw new Error('יש לבחור קובץ PDF עד 4 מגה־בייט');
    }
    const content = await new Promise<string>((resolve,reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('קריאת הקובץ נכשלה'));
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.readAsDataURL(file);
    });
    return this.access.call<{storagePath:string}>('accessFarmBillingReceipt',{action:'upload',farmId,content});
  }

  async downloadReceipt(path: string) {
    const {content} = await this.access.call<{content:string}>('accessFarmBillingReceipt',{action:'download',path});
    const bytes = Uint8Array.from(atob(content), c => c.charCodeAt(0));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
    link.download = path.split('/').pop() || 'receipt.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  async upsertCustomer(payload: any) {
    return this.access.call<any>('upsertFarmBillingCustomer',payload);
  }

  async createPaymentLink(payload: {
    farm_id: string;
    customer_id?: string | null;
    amount_agorot: number;
    description: string;
    payment_type: BillingPaymentType;
    billing_day?: number;
  }) {
    return this.access.call<any>('createFarmBillingPaymentLink',payload);
  }

  async markPaidManually(payload: any) {
    return this.access.call<any>('markFarmBillingPaidManually',payload);
  }

  async stopBilling(payload: {
    farm_id: string;
    customer_id?: string | null;
    stop: boolean;
    reason?: string;
  }) {
    return this.access.call<any>('setFarmBillingStopped',payload);
  }

  async cancelPayment(paymentId: string) {
    return this.access.call<any>('cancelFarmBillingPayment',{ paymentId });
  }

  async resendReceipt(paymentId: string) {
    return this.access.call<any>('sendFarmBillingReceipt',{ paymentId });
  }
}
