import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { PageHeaderComponent } from '../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-parent-home',
  templateUrl: './parent-home.html',
  styleUrls: ['./parent-home.scss'],
  imports: [PageHeaderComponent],
})
export class ParentHomeComponent {
  constructor(private router: Router) {}

  goTo(path: string) {
    this.router.navigate(['/parent', path]);
  }
}
