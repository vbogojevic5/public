import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {
  private showHeaderSubject = new BehaviorSubject<boolean>(true);
  private showSidebarSubject = new BehaviorSubject<boolean>(true);

  public showHeader$ = this.showHeaderSubject.asObservable();
  public showSidebar$ = this.showSidebarSubject.asObservable();

  constructor() { }

  setShowHeader(show: boolean): void {
    this.showHeaderSubject.next(show);
  }

  setShowSidebar(show: boolean): void {
    this.showSidebarSubject.next(show);
  }

  setLayout(showHeader: boolean, showSidebar: boolean): void {
    this.showHeaderSubject.next(showHeader);
    this.showSidebarSubject.next(showSidebar);
  }
}
