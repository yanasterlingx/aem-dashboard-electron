import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { NgChartsModule } from 'ng2-charts';
import { DashboardComponent } from './dashboard.component';
import { environment } from '../../../environments/environment';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DashboardComponent],
      imports: [RouterTestingModule, HttpClientTestingModule, NgChartsModule]
    }).compileComponents();

    const fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges(); // triggers ngOnInit -> loadDashboard()
  });

  afterEach(() => httpMock.verify());

  it('should create and start in a loading state', () => {
    expect(component).toBeTruthy();
    expect(component.isLoading).toBeTrue();
  });

  it('should build chart and table data from the API response', () => {
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/dashboard`);
    req.flush({
      chartDonut: [{ label: 'Active', value: 60 }, { label: 'Inactive', value: 40 }],
      chartbar: [{ label: 'Jan', value: 5 }, { label: 'Feb', value: 9 }],
      tableUsers: [{ id: 1, name: 'Jane Doe', role: 'Admin' }]
    });

    expect(component.isLoading).toBeFalse();
    expect(component.loadError).toBeNull();
    expect(component.donutChartData.labels).toEqual(['Active', 'Inactive']);
    expect(component.donutChartData.datasets[0].data).toEqual([60, 40]);
    expect(component.barChartData.labels).toEqual(['Jan', 'Feb']);
    expect(component.tableColumns).toEqual(['id', 'name', 'role']);
    expect(component.totalRecords).toBe(1);
  });

  it('should set loadError when the request fails', () => {
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/dashboard`);
    req.flush('Server error', { status: 500, statusText: 'Internal Server Error' });

    expect(component.isLoading).toBeFalse();
    expect(component.loadError).toContain('could not load');
  });

  it('should show an offline-specific error when signed in via the offline cache', () => {
    // Flush the request ngOnInit already fired in beforeEach, so it
    // doesn't leak into this test's HttpTestingController.verify().
    httpMock.expectOne(`${environment.apiBaseUrl}/dashboard`).flush({
      chartDonut: [],
      chartbar: [],
      tableUsers: []
    });

    component.signedInOffline = true;
    component.loadDashboard();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/dashboard`);
    req.flush('offline', { status: 0, statusText: 'Unknown Error' });

    expect(component.loadError).toContain('signed in offline');
  });
});
