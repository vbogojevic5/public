import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { LayoutService } from './services/layout.service';
import { NavbarComponent } from './components/navbar/navbar.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent, SidebarComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  showHeader$: Observable<boolean>;
  showSidebar$: Observable<boolean>;

  constructor(
    private layoutService: LayoutService,
    private router: Router
  ) {
    this.showHeader$ = this.layoutService.showHeader$;
    this.showSidebar$ = this.layoutService.showSidebar$;
  }

  ngOnInit(): void {
    // Listen to route changes to show/hide header and sidebar
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateLayout((event as NavigationEnd).url);
      });

    // Set initial layout based on current route
    this.updateLayout(this.router.url);
  }

  private updateLayout(url: string): void {
    const authPages = ['/login', '/register', '/admin/login', '/organization-setup'];
    const isAuthPage = authPages.some(page => url.startsWith(page));
    
    if (isAuthPage) {
      this.layoutService.setLayout(false, false);
    } else {
      this.layoutService.setLayout(true, true);
    }
  }
}
