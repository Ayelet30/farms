
import { Injectable, signal } from '@angular/core';

import {
  ensureTenantContextReady,
  dbTenant,
  getCurrentFarmMetaSync,
  getSupabaseClient
} from './supabaseClient.service';

@Injectable({
  providedIn: 'root'
})
export class ParentOffersManagementService {

  // מספר ההצעות שאושרו וממתינות לטיפול
  readonly pendingTreatmentCount = signal(0);

  // משתנה בכל פעם שמתקבל עדכון מהשרת
  readonly changesVersion = signal(0);

  private channel: any = null;
  private currentSchema: string | null = null;

  private subscriptionGeneration = 0;
  private countRefreshTimer: ReturnType<typeof setTimeout> | null = null;

  async refreshTenant(): Promise<void> {
    await ensureTenantContextReady();

    const farm = getCurrentFarmMetaSync();
    const schema = farm?.schema_name ?? null;

    if (!schema) {
      await this.stopListening();
      this.pendingTreatmentCount.set(0);
      return;
    }

    if (schema !== this.currentSchema) {
      await this.stopListening();

      this.currentSchema = schema;
      await this.listenRealtime(schema);
    }

    await this.reloadCount();
  }

  async reloadCount(): Promise<void> {
    await ensureTenantContextReady();

    const schemaAtStart = this.currentSchema;

    if (!schemaAtStart) {
      this.pendingTreatmentCount.set(0);
      return;
    }

    const { count, error } = await dbTenant()
      .from('parent_lesson_offers')
      .select('id', {
        count: 'exact',
        head: true
      })
      .eq('status', 'accepted')
      .eq('processing_status', 'pending');

    if (schemaAtStart !== this.currentSchema) {
      return;
    }

    if (error) {
      console.error(
        'Failed loading parent offers count:',
        error
      );
      return;
    }

    this.pendingTreatmentCount.set(count ?? 0);
  }

  private scheduleCountRefresh(): void {
    if (this.countRefreshTimer !== null) {
      clearTimeout(this.countRefreshTimer);
    }

    const generation = this.subscriptionGeneration;
    const schema = this.currentSchema;

    this.countRefreshTimer = setTimeout(() => {
      this.countRefreshTimer = null;

      if (
        generation !== this.subscriptionGeneration ||
        schema !== this.currentSchema ||
        !schema
      ) {
        return;
      }

      void this.reloadCount();
    }, 350);
  }

  private async listenRealtime(
    schema: string
  ): Promise<void> {

    const client = getSupabaseClient();
    const generation = ++this.subscriptionGeneration;

    this.channel = client
      .channel(`parent-offers-management-${schema}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema,
          table: 'parent_lesson_offers'
        },
        () => {
          if (
            generation !== this.subscriptionGeneration ||
            schema !== this.currentSchema
          ) {
            return;
          }

          this.changesVersion.update(version => version + 1);
          this.scheduleCountRefresh();
        }
      )
      .subscribe(status => {
        if (
          generation !== this.subscriptionGeneration ||
          schema !== this.currentSchema
        ) {
          return;
        }

        if (status === 'SUBSCRIBED') {
          // מסנכרנים נתונים גם לאחר חיבור מחדש
          this.changesVersion.update(version => version + 1);
          void this.reloadCount();
        }

        if (status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT') {
          console.error(
            'Parent offers realtime connection:',
            status
          );
        }
      });
  }

  private async stopListening(): Promise<void> {
    this.subscriptionGeneration++;

    if (this.countRefreshTimer !== null) {
      clearTimeout(this.countRefreshTimer);
      this.countRefreshTimer = null;
    }

    const oldChannel = this.channel;

    this.channel = null;
    this.currentSchema = null;

    if (oldChannel) {
      await getSupabaseClient().removeChannel(oldChannel);
    }
  }
}
