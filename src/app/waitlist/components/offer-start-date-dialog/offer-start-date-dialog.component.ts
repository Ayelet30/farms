import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    MAT_DIALOG_DATA,
    MatDialogRef
} from '@angular/material/dialog';

export interface OfferStartDateDialogData {
    originalDate: string;
    existingEndDate: string;
    earliestDate: string;
    weekdayName: string;
}

@Component({
    selector: 'app-offer-start-date-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule
    ],
    templateUrl: './offer-start-date-dialog.component.html',
    styleUrls: ['./offer-start-date-dialog.component.scss']
})
export class OfferStartDateDialogComponent {

    readonly data =
        inject<OfferStartDateDialogData>(MAT_DIALOG_DATA);

    private readonly dialogRef =
        inject(MatDialogRef<OfferStartDateDialogComponent>);

    selectedDate = this.data.earliestDate;

    error: string | null = null;

    onDateChange(value: string): void {
        this.selectedDate = value;
        this.validateDate();
    }

    private validateDate(): boolean {

        this.error = null;

        if (
            !this.selectedDate ||
            this.selectedDate < this.data.earliestDate
        ) {
            this.error =
                'יש לבחור תאריך לאחר סיום הסדרה הקיימת.';

            return false;
        }

        const originalDay = new Date(
            this.data.originalDate + 'T00:00:00Z'
        ).getUTCDay();

        const selectedDay = new Date(
            this.selectedDate + 'T00:00:00Z'
        ).getUTCDay();

        if (selectedDay !== originalDay) {

            this.error =
                `יש לבחור תאריך שחל ביום ${this.data.weekdayName}.`;

            return false;
        }

        return true;
    }

    chooseNewDate(): void {

        if (!this.validateDate()) {
            return;
        }

        this.dialogRef.close(this.selectedDate);
    }

    chooseOriginalDate(): void {
        this.dialogRef.close(this.data.originalDate);
    }

    cancel(): void {
        this.dialogRef.close(null);
    }
}