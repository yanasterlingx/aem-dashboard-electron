export interface DashboardUserRow {
  [key: string]: unknown;
  id?: number | string;
  name?: string;
  email?: string;
  role?: string;
  status?: string;
}

export interface ChartDatum {
  [key: string]: unknown;
  label?: string;
  name?: string;
  value?: number;
}

export interface DashboardResponse {
  chartDonut: ChartDatum[];
  chartbar: ChartDatum[];
  tableUsers: DashboardUserRow[];
}
