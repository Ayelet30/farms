// src/app/services/farm-settings.service.ts
import { Injectable } from '@angular/core';
import { dbTenant } from './supabaseClient.service';

export interface FarmSettings {
  iscreatebillingcharge?: boolean | null; // תקופת הרצה - הכנסת ילדים רשומים למערכת לא מחייבים דמי רישום.
  registration_fee?: number | null;
  operating_hours_start?: string | null;
  operating_hours_end?: string | null;
  lesson_duration_minutes?: number | null;

  // NEW
  monthly_billing_day?: number | null;
  timezone?: string | null;
  working_days?: number[] | null;
  time_slot_minutes?: number | null;

  cancel_before_hours?: number | null;
    leave_buffer_minutes?: number | null;
  late_cancel_policy?: 'CHARGE_FULL' | 'CHARGE_PARTIAL' | 'NO_CHARGE' | 'NO_MAKEUP' | null;
  late_cancel_fee_amount?: number | null;

  makeup_allowed_days_ahead?: number | null;
    parent_booking_days_ahead?: number | null;
  require_instructor_note_on_presence?: boolean;
  attendance_default?: 'ASSUME_ATTENDED' | 'ASSUME_ABSENT' | 'REQUIRE_MARKING' | null;

  send_lesson_reminder?: boolean | null;
  reminder_hours_before?: number | null;
  reminder_channel?: 'EMAIL' | 'SMS' | 'APP' | null;
  quiet_hours_start?: string | null;
  quiet_hours_end?: string | null;

   enable_discounts?: boolean | null;
  late_payment_fee?: number | null;
  interest_percent_monthly?: number | null;

  parent_cancel_makeup_allowed?: boolean | null;
  farm_cancel_makeup_allowed?: boolean | null;
  parent_cancel_charge_before_deadline?: boolean | null;
  parent_cancel_charge_after_deadline?: boolean | null;
  parent_cancel_charge_timing?: 'at_cancel' | 'at_makeup' | null;
  parent_makeup_is_billable?: boolean | null;
  farm_cancel_is_billable?: boolean | null;
  farm_makeup_is_billable?: boolean | null;
  farm_cancel_charge_target?:
    | 'cancelled_lesson'
    | 'makeup_lesson'
    | null;
}



// Read from the current tenant. Older schemas and denied reads retain the original rule.
export async function instructorNoteRequired(db: ReturnType<typeof dbTenant>): Promise<boolean> {
  try {
    const { data, error } = await db.from('farm_settings')
      .select('require_instructor_note_on_presence')
      .eq('id', '00000000-0000-0000-0000-000000000001').maybeSingle();
    return !!error || data?.require_instructor_note_on_presence !== false;
  } catch {
    return true;
  }
}

@Injectable({ providedIn: 'root' })
export class FarmSettingsService {

  // dbTenant() returns a stable client per schema and authentication context.
  private requests = new WeakMap<object, Promise<FarmSettings | null>>();

  async loadSettings(forceReload = false): Promise<FarmSettings | null> {
    const db = dbTenant();
    let request = this.requests.get(db);
    if (!request || forceReload) {
      request = this.readSettings(db);
      this.requests.set(db, request);
    }
    try {
      const settings = await request;
      if (dbTenant() !== db || this.requests.get(db) !== request) {
        throw new Error('החווה או הגדרותיה השתנו במהלך הטעינה');
      }
      return settings;
    } catch (error) {
      if (this.requests.get(db) === request) this.requests.delete(db);
      throw error;
    }
  }

  private async readSettings(db: ReturnType<typeof dbTenant>): Promise<FarmSettings | null> {
    const { data, error } = await db.from('farm_settings').select('*')
      .order('updated_at', { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    return data ?? null;
  }

  /**
   * קיצור דרך לשליפה ישירה של registration_fee
   */
  async getRegistrationFee(): Promise<number> {
    const settings = await this.loadSettings();
    return settings?.registration_fee ?? 0;
  }

  async getIsCreateBillingCharge(): Promise<boolean> {
    const settings = await this.loadSettings();
    return settings?.iscreatebillingcharge ?? false;
  } 

  clearCache() {
    this.requests = new WeakMap();
  }

  
}
