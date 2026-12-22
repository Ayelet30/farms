import { Component, Inject } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

@Component({
  standalone: true,
  selector: 'app-reset-password-confirm-dialog',
  templateUrl: './reset-password-confirm-dialog.component.html',
  styleUrls: ['./reset-password-confirm-dialog.component.scss'],
  imports: [MatDialogModule, MatButtonModule],
})
export class ResetPasswordConfirmDialogComponent {
  constructor(
    private dialogRef: MatDialogRef<ResetPasswordConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { email: string }
  ) {}

  onCancel() {
    this.dialogRef.close(false);
  }

  onConfirm() {
    this.dialogRef.close(true);
  }
}
