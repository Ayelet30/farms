
import { Injectable } from '@angular/core';

import {
  dbTenant,
  ensureTenantContextReady
} from './legacy-compat';

export interface ParentLessonOffer {
  id: string;
  waitlist_entry_id: string;
  series_start_date: string;
  start_time: string;
  end_time: string;
  instructor_id: string;
  riding_type_id: string;
  expires_at: string;
  status: 'pending';
  sent_at: string;
  parent_warnings: {
    date: string;
    reason: string;
}[];
}

export type ParentOfferResponse = 'accepted' | 'declined';

export type ParentOfferResponseResult =
  | 'accepted'
  | 'declined'
  | 'expired';

@Injectable({
  providedIn: 'root'
})
export class ParentOffersService {

  async loadPendingOffers(): Promise<ParentLessonOffer[]> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant()
      .from('parent_lesson_offers')
      .select(`
        id,
        waitlist_entry_id,
        series_start_date,
        start_time,
        end_time,
        instructor_id,
        riding_type_id,
        expires_at,
        status,
sent_at,
parent_warnings
      `)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .order('expires_at', { ascending: true });

    if (error) {
      throw error;
    }

    return (data ?? []) as ParentLessonOffer[];
  }

  async respondToOffer(
    offerId: string,
    response: ParentOfferResponse
  ): Promise<ParentOfferResponseResult> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant().rpc(
      'parent_offer_respond',
      {
        p_offer_id: offerId,
        p_response: response
      }
    );

    if (error) {
      throw error;
    }

    if (
      data !== 'accepted' &&
      data !== 'declined' &&
      data !== 'expired'
    ) {
      throw new Error('התקבלה תשובה לא תקינה מהשרת.');
    }

    return data;
  }
}
