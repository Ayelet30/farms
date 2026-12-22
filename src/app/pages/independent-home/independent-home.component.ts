import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-independent-home',
    standalone: true,
    imports: [PageHeaderComponent, CommonModule],
    templateUrl: './independent-home.component.html',
    styleUrls: ['./independent-home.component.scss'],
})
export class IndependentHomeComponent {

}