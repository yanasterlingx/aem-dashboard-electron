import { Component, OnInit } from '@angular/core';
import { ChartData, ChartOptions } from 'chart.js';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { PlatformService } from '../../core/services/platform.service';
import { ChartDatum, DashboardUserRow } from '../../core/models/dashboard.model';

const DONUT_PALETTE = ['#00B8A9', '#FFB648', '#1C3656', '#FF5C72', '#2ECC71', '#6B7686'];
const BAR_COLOR = '#00B8A9';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  isLoading = true;
  loadError: string | null = null;

  /**
   * True when the user signed in via the offline PouchDB cache (no network
   * at login time). The dashboard still tries its normal API call — the
   * user may have reconnected since logging in — but if that call fails,
   * the error state below explains why instead of showing a generic message.
   */
  signedInOffline = false;

  tableUsers: DashboardUserRow[] = [];
  tableColumns: string[] = [];

  totalRecords = 0;

  // Donut chart (chart.js)
  donutChartData: ChartData<'doughnut'> = { labels: [], datasets: [{ data: [] }] };
  donutChartOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 10, padding: 16, font: { family: 'Inter', size: 12 } }
      }
    },
    cutout: '68%'
  };

  // Bar chart (chart.js)
  barChartData: ChartData<'bar'> = { labels: [], datasets: [{ data: [], label: 'Value' }] };
  barChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { family: 'Inter', size: 11 } } },
      y: { grid: { color: '#E4E8EE' }, ticks: { font: { family: 'JetBrains Mono', size: 11 } } }
    }
  };

  constructor(
    private dashboardService: DashboardService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    public platform: PlatformService
  ) {}

  get isElectron(): boolean {
    return this.platform.isElectron;
  }

  ngOnInit(): void {
    this.signedInOffline = this.route.snapshot.queryParamMap.get('offline') === 'true';
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.loadError = null;

    this.dashboardService
      .getOverview()
      .pipe(finalize(() => (this.isLoading = false)))
      .subscribe({
        next: data => {
          this.buildDonutChart(data.chartDonut ?? []);
          this.buildBarChart(data.chartbar ?? []);
          this.buildTable(data.tableUsers ?? []);
        },
        error: () => {
          this.loadError = this.signedInOffline
            ? 'You are signed in offline, so live dashboard data is not available. Reconnect to the network and try again.'
            : 'We could not load the dashboard data. Please try again.';
        }
      });
  }

  signOut(): void {
    this.authService.logout();
    this.router.navigate(['/sign-in']);
  }

  private buildDonutChart(rows: ChartDatum[]): void {
    const labels = rows.map((row, i) => String(row.label ?? row.name ?? `Segment ${i + 1}`));
    const values = rows.map(row => Number(row.value ?? 0));

    this.donutChartData = {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: DONUT_PALETTE,
          borderWidth: 0,
          hoverOffset: 6
        }
      ]
    };
  }

  private buildBarChart(rows: ChartDatum[]): void {
    const labels = rows.map((row, i) => String(row.label ?? row.name ?? `Item ${i + 1}`));
    const values = rows.map(row => Number(row.value ?? 0));

    this.barChartData = {
      labels,
      datasets: [
        {
          data: values,
          label: 'Value',
          backgroundColor: BAR_COLOR,
          borderRadius: 6,
          maxBarThickness: 36
        }
      ]
    };
  }

  private buildTable(rows: DashboardUserRow[]): void {
    this.tableUsers = rows;
    this.totalRecords = rows.length;
    this.tableColumns = rows.length > 0 ? Object.keys(rows[0]) : [];
  }

  trackByIndex(index: number): number {
    return index;
  }
}
