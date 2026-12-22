import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './loading-panel.component.html',
  styleUrls: ['./loading-panel.component.scss']
})
export class LoadingPanelComponent {
  @Input({ required: true }) message!: string;
  @Input() description = '';
}