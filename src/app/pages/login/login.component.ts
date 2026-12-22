import { Component, ElementRef, inject, Optional, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from 'firebase/auth';

import { FormsModule } from '@angular/forms';
import { Auth } from '@angular/fire/auth';
import { CurrentUserService } from '../../core/auth/current-user.service';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

import { ResetPasswordConfirmDialogComponent } from './reset-password-confirm-dialog/reset-password-confirm-dialog.component';
import { UiTipDirective } from '../../shared/directives/ui-tip.directive';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, UiTipDirective],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  email = '';
  password = '';
  errorMessage = '';
  resetting = false;
  invalidField: 'email' | 'password' | null = null;
  @ViewChild('emailInput') private emailInput!: ElementRef<HTMLInputElement>;
  @ViewChild('passwordInput') private passwordInput!: ElementRef<HTMLInputElement>;
  isLoading = false;
  successMessage = '';
  showPassword = false;

  private auth = inject(Auth);

  constructor(
    private router: Router,
    private cuSvc: CurrentUserService,
    private dialog: MatDialog,
    @Optional() private dialogRef?: MatDialogRef<LoginComponent>
  ) {
    (this.auth as any).languageCode = 'he';
  }

  private routeByRole(role: string | null | undefined): string {
    switch ((role || '').toLowerCase()) {
      case 'parent': return '/parent';
      case 'instructor': return '/instructor';
      case 'secretary': return '/secretary';
      case 'independent': return '/independent';
      case 'admin': return '/admin';
      case 'manager':
      case 'coordinator': return '/ops';
      default: return '/home';
    }
  }

  clearFeedback() {
    this.invalidField = null;
    this.errorMessage = '';
    this.successMessage = '';
  }

  private validateEmail(): boolean {
    this.email = this.email.trim();
    if (this.email && !this.emailInput.nativeElement.validity.typeMismatch) return true;
    this.invalidField = 'email';
    this.errorMessage = this.email ? 'כתובת הדוא״ל אינה תקינה.' : 'יש להזין כתובת דוא״ל.';
    this.emailInput.nativeElement.focus();
    return false;
  }

  async login() {
    if (this.isLoading) return;
    this.clearFeedback();
    if (!this.validateEmail()) return;
    if (!this.password) {
      this.invalidField = 'password';
      this.errorMessage = 'יש להזין סיסמה.';
      this.passwordInput.nativeElement.focus();
      return;
    }
    this.isLoading = true;
    try {
      await signInWithEmailAndPassword(this.auth, this.email, this.password);
      const { selected } = await this.cuSvc.hydrateAfterLogin();
      const activeRole = selected?.role_in_tenant ?? this.cuSvc.current?.role;
      const target = this.routeByRole(activeRole);
      this.dialogRef?.close({ success: true, role: activeRole, target });

      // ממתינים שהניווט יסתיים לפני סיום הטעינה
      await this.router.navigateByUrl(target);

    } catch (e: any) {
      const code = e?.code || '';
      if (code === 'auth/invalid-credential') {
        this.errorMessage = 'כתובת הדוא״ל או הסיסמה שגויה.';
      } else if (code === 'auth/invalid-email') {
        this.errorMessage = 'כתובת הדוא״ל אינה תקינה.';
      } else if (code === 'auth/missing-password') {
        this.errorMessage = 'יש להזין סיסמה.';
      } else if (code === 'auth/too-many-requests') {
        this.errorMessage = 'בוצעו ניסיונות רבים מדי. נסו שוב מאוחר יותר.';
      } else {
        this.errorMessage = 'לא הצלחנו להתחבר. נסו שוב בעוד כמה רגעים.';
        console.error(e);
      }
    } finally {
      this.isLoading = false;   // ← הטעינה מסתיימת אחרי ניווט / שגיאה
    }
  }

  async forgotPassword(): Promise<void> {
    if (this.isLoading) return;
    this.clearFeedback();
    if (!this.validateEmail()) return;
    const email = this.email;
    const dialogRef = this.dialog.open(ResetPasswordConfirmDialogComponent, {
      width: '400px',
      maxWidth: 'calc(100vw - 24px)',
      direction: 'rtl',
      data: { email },
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());
    if (!confirmed) {
      return; // המשתמש בחר ביטול
    }

    this.resetting = true;
    this.isLoading = true;

    try {
      await sendPasswordResetEmail(this.auth, email);

      // הודעת הצלחה כללית (הנכונה מבחינה אבטחתית)
      this.successMessage =
        'אם הכתובת רשומה במערכת, יישלח אליה קישור לאיפוס הסיסמה.';
    } catch (e: any) {
      console.error('forgotPassword error:', e);
      const code = e?.code || '';

      if (code === 'auth/invalid-email') {
        this.errorMessage = 'כתובת הדוא״ל אינה תקינה.';
      } else if (code === 'auth/too-many-requests') {
        this.errorMessage = 'בוצעו ניסיונות רבים מדי. נסו שוב מאוחר יותר.';
      } else {
        this.errorMessage = 'אירעה שגיאה בשליחת מייל האיפוס.';
      }
    } finally {
      this.isLoading = false;
      this.resetting = false;
    }
  }
}
