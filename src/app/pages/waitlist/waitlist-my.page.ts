import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RidingType } from '../../Types/waitlist.types';
import { WaitlistService } from '../../services/waitlist.service';
import { CurrentUserService } from '../../core/auth/current-user.service';

@Component({
  selector: 'app-waitlist-my',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './waitlist-my.page.html',
  styleUrls: ['./waitlist-my.page.scss'],
})
export class WaitlistMyPage implements OnInit {
  loading = signal(false);
  errorText = signal<string | null>(null);
  items = signal<Awaited<ReturnType<WaitlistService['listMyEntries']>>>([]);
  typesById = signal<Record<string, RidingType>>({});

  constructor(
    private wl: WaitlistService,
    private cu: CurrentUserService
  ) {}

  async ngOnInit() {
    await this.refresh();
  }

  async refresh() {
    this.loading.set(true);
    this.errorText.set(null);
    this.items.set([]);
    try {
      await this.cu.waitUntilReady();
      const [types, entries] = await Promise.all([
        this.wl.listRidingTypes(),
        this.wl.listMyEntries(),
      ]);
      const map: Record<string, RidingType> = {};
      for (const t of types) map[t.id] = t;
      this.typesById.set(map);
      this.items.set(entries);
      if (entries.some(e => e.incomplete)) this.errorText.set('חלק מפרטי הבקשות לא נטענו. נסו לרענן את העמוד.');
    } catch (e: any) {
      this.errorText.set(e?.message ?? 'שגיאה בטעינת רשימת ההמתנה שלי');
    } finally {
      this.loading.set(false);
    }
  }

  async cancel(id: string) {
    try {
      await this.wl.setStatus(id, 'cancelled');
      await this.refresh();
    } catch (e: any) {
      this.errorText.set(e?.message ?? 'שגיאה בביטול');
    }
  }

  async togglePause(e: {id: string; status: string}) {
    try {
      await this.wl.setStatus(e.id, e.status === 'paused' ? 'active' : 'paused');
      await this.refresh();
    } catch (err: any) {
      this.errorText.set(err?.message ?? 'שגיאה בעדכון סטטוס');
    }
  }

  typeNames(ids: string[]) {
    return ids.map(id => this.typesById()[id]?.name || 'שם סוג הרכיבה אינו זמין').join(', ');
  }
}
