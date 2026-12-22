import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { dbTenant, getCurrentUserData } from '../../services/legacy-compat';
import { OnDestroy } from '@angular/core';
// ...
type ParentNotify = {
  email?: boolean;
  sms?: boolean;
  whatsapp?: boolean;
};


@Component({
  selector: 'app-parent-details',
  standalone: true,
  imports: [PageHeaderComponent, CommonModule, FormsModule],
  templateUrl: './parent-details.html',
  styleUrls: ['./parent-details.scss']
})

export class ParentDetailsComponent implements OnInit, OnDestroy {

  ngOnDestroy() {
    if (this.infoTimer) clearTimeout(this.infoTimer);
  }
  parent: any = null;
  children: any[] = [];
  visibleChildren: any[] = [];
  loginEmail = '';
  loading = true;
  isEditing = false;
  error?: string;


  editableParent: any = {
    first_name: '',
    last_name: '',
    address: '',
    phone: '',
    secondary_phone: '',
    email: '',
    secondary_email: '',
    notify: {
      email: true,
      sms: false,
      whatsapp: false,
    } as ParentNotify,
  };

  showConfirmDialog = false;
  secondaryPhoneError = '';
  secondaryEmailError = '';

  phoneError = '';
  emailError = '';
  infoMessage: string | null = null;
  private infoTimer: ReturnType<typeof setTimeout> | null = null;


  // SELECT מפורש
  private readonly PARENT_SELECT =
    'uid, id_number, first_name, last_name, address, phone, secondary_phone, email, secondary_email, notify, billing_day_of_month';

  private readonly CHILD_SELECT =
    'child_uuid, first_name, last_name, gov_id, birth_date, gender, funding_source_id, status, medical_notes, parent_uid';
  async ngOnInit() {
    try {
      const user = await getCurrentUserData();
      this.loginEmail = String(user?.email ?? '').trim();
      if (!user?.uid) {
        this.loading = false;
        this.error = 'משתמש לא מחובר';
        return;
      }

      const dbc = dbTenant();

      // שליפת פרטי ההורה מהסכמה של הטננט
      const { data: parentData, error: parentError } = await dbc
        .from('parents')
        .select(this.PARENT_SELECT)
        .eq('uid', user.uid)
        .single();

      if (parentError) {
        this.error = parentError.message ?? 'שגיאה בטעינת הורה';
        this.loading = false;
        return;
      }

      this.parent = parentData;


      this.editableParent = {
        first_name: parentData.first_name ?? '',
        last_name: parentData.last_name ?? '',
        address: parentData.address ?? '',
        phone: parentData.phone ?? '',
        secondary_phone: parentData.secondary_phone ?? '',
        email: parentData.email ?? '',
        secondary_email: parentData.secondary_email ?? '',
        notify: {
          email: parentData.notify?.email ?? true,
          sms: parentData.notify?.sms ?? false,
          whatsapp: parentData.notify?.whatsapp ?? false,
        } as ParentNotify,
      };

      // שליפת הילדים של ההורה
      const { data: childrenData, error: childrenError } = await dbc
        .from('children')
        .select(this.CHILD_SELECT)
        .eq('parent_uid', parentData.uid);

      if (childrenError) {
        this.error = childrenError.message ?? 'שגיאה בטעינת ילדים';
        this.loading = false;
        return;
      }

      this.children = childrenData ?? [];
      this.visibleChildren = this.children.filter(c => c.status !== 'Deleted');
    } catch (e: any) {
      this.error = e?.message ?? 'שגיאה לא צפויה';
    } finally {
      this.loading = false;
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'Active':
        return 'פעיל';

      case 'Pending Addition Approval':
        return 'ממתין לאישור הוספת ילד';

      case 'Pending Deletion Approval':
        return 'ממתין לאישור מחיקה';

      case 'Deleted':
        return 'נמחק';

      default:
        return 'לא ידוע';
    }
  }
  private showInfo(msg: string, ms = 5000) {
    this.infoMessage = msg;
    if (this.infoTimer) clearTimeout(this.infoTimer);
    this.infoTimer = setTimeout(() => {
      this.infoMessage = null;
      this.infoTimer = null;
    }, ms);
  }

  private validateParent(): boolean {
    const phoneRegex = /^05\d{8}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    this.phoneError = '';
    this.emailError = '';
    this.secondaryPhoneError = '';
    this.secondaryEmailError = '';

    if (!phoneRegex.test(this.editableParent.phone || '')) {
      this.phoneError =
        'מספר טלפון לא תקין. יש להזין מספר סלולרי בן 10 ספרות המתחיל ב-05.';
      return false;
    }

    if (
      this.editableParent.secondary_phone &&
      !phoneRegex.test(this.editableParent.secondary_phone)
    ) {
      this.secondaryPhoneError =
        'מספר הטלפון הנוסף אינו תקין.';
      return false;
    }

    if (!emailRegex.test(this.editableParent.email || '')) {
      this.emailError = 'כתובת מייל לא תקינה.';
      return false;
    }

    if (
      this.editableParent.secondary_email &&
      !emailRegex.test(this.editableParent.secondary_email)
    ) {
      this.secondaryEmailError =
        'כתובת המייל הנוספת אינה תקינה.';
      return false;
    }

    return true;
  }

  getAge(dateString: string): number {
    if (!dateString) return 0;
    const birth = new Date(dateString);
    const diff = Date.now() - birth.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  }

  enableEditing() {
    this.isEditing = true;
    this.phoneError = '';
    this.emailError = '';
    this.error = undefined;

    this.editableParent = {
      first_name: this.parent?.first_name ?? '',
      last_name: this.parent?.last_name ?? '',
      address: this.parent?.address ?? '',
      phone: this.parent?.phone ?? '',
      secondary_phone: this.parent?.secondary_phone ?? '',
      email: this.parent?.email ?? '',
      secondary_email: this.parent?.secondary_email ?? '',
      notify: {
        email: this.parent?.notify?.email ?? true,
        sms: this.parent?.notify?.sms ?? false,
        whatsapp: this.parent?.notify?.whatsapp ?? false,
      } as ParentNotify,
    };

    this.infoMessage = null;
  }


  cancelEdit() {
    this.isEditing = false;
    this.phoneError = '';
    this.emailError = '';
    this.error = undefined;
    this.editableParent = { ...this.parent };
  }
  // בתוך ParentDetailsComponent

  onSaveClick() {
    this.error = undefined;

    // אם יש שגיאות – לא נפתח מודאל
    if (!this.validateParent()) {
      return;
    }

    this.showConfirmDialog = true;
  }
  confirmSave() {
    this.showConfirmDialog = false;
    this.saveParent();
  }

  cancelSaveDialog() {
    this.showConfirmDialog = false;     // לסגור מודאל
    this.cancelEdit();                  // ⬅️ לצאת ממצב עריכה ולהחזיר ערכים מקוריים
  }


  async saveParent() {
    try {
      const dbc = dbTenant();

      const { error } = await dbc
        .from('parents')
        .update({
          first_name: this.editableParent.first_name,
          last_name: this.editableParent.last_name,
          address: this.editableParent.address,
          phone: this.editableParent.phone,
          secondary_phone: this.editableParent.secondary_phone,
          email: this.editableParent.email,
          secondary_email: this.editableParent.secondary_email,
          notify: this.editableParent.notify,
        })
        .eq('uid', this.parent.uid);


      if (error) {
        this.error = error.message ?? 'שגיאה בשמירת פרטי ההורה';
        return;
      }

      this.parent = {
        ...this.parent,
        ...this.editableParent
      }; this.isEditing = false;
      this.error = undefined;
      this.showInfo('פרטי ההורה נשמרו בהצלחה');
    } catch (e: any) {
      this.error = e?.message ?? 'שגיאה לא צפויה בשמירה';
    }
  }
  get emailChanged(): boolean {
    if (!this.isEditing || !this.parent) return false;

    const originalEmail = String(this.parent.email ?? '').trim().toLowerCase();
    const updatedEmail = String(this.editableParent.email ?? '').trim().toLowerCase();

    return originalEmail !== updatedEmail;
  }
}
