import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CurrentOrganizationService {
  private currentOrganizationIdSubject = new BehaviorSubject<string | null>(null);
  public currentOrganizationId$ = this.currentOrganizationIdSubject.asObservable();

  constructor() {
    // Initialize from localStorage
    this.loadFromStorage();
    
    // Listen for organization changes
    window.addEventListener('organizationChanged', (event: any) => {
      const organizationId = event.detail.organizationId;
      this.setCurrentOrganizationId(organizationId);
    });
  }

  private loadFromStorage(): void {
    const storedOrgId = localStorage.getItem('activeOrganizationId');
    if (storedOrgId) {
      this.currentOrganizationIdSubject.next(storedOrgId);
    }
  }

  setCurrentOrganizationId(organizationId: string): void {
    localStorage.setItem('activeOrganizationId', organizationId);
    this.currentOrganizationIdSubject.next(organizationId);
  }

  getCurrentOrganizationId(): string | null {
    return this.currentOrganizationIdSubject.value;
  }

  clearCurrentOrganization(): void {
    localStorage.removeItem('activeOrganizationId');
    this.currentOrganizationIdSubject.next(null);
  }
}
