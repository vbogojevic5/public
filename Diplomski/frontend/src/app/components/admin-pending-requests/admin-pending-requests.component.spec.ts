import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminPendingRequestsComponent } from './admin-pending-requests.component';

describe('AdminPendingRequestsComponent', () => {
  let component: AdminPendingRequestsComponent;
  let fixture: ComponentFixture<AdminPendingRequestsComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [AdminPendingRequestsComponent]
    });
    fixture = TestBed.createComponent(AdminPendingRequestsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
