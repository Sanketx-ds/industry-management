export type ShiftFilter = 'All' | 'Morning' | 'Afternoon' | 'Night';

export interface ShiftDistributionItem {
  shift: 'Morning' | 'Afternoon' | 'Night';
  hoursLabel: string;
  employees: number;
  percentage: number;
  attendanceRate: number;
  avgProductivity: number;
  monthlyCostInr: number;
}

export interface DepartmentProductivityItem {
  department: 'Production' | 'Packaging' | 'Quality Control' | 'Maintenance';
  employees: number;
  productivityPct: number;
  targetPct: number;
  overtimeHours: number;
  unitOutputLabel: string;
  shiftBreakdown: Record<'Morning' | 'Afternoon' | 'Night', number>;
}

export interface LabourCostItem {
  category: 'Salaries' | 'Overtime' | 'Bonuses' | 'Other Expenses';
  amountInr: number;
  percentage: number;
  note: string;
}

export interface MonthlyProductivityPoint {
  month: string;
  productivityPct: number;
  targetPct: number;
  attendancePct: number;
  deltaFromPrevPct: number;
}

export interface LabourKpis {
  totalEmployees: number;
  attendanceRatePct: number;
  avgProductivityPct: number;
  totalLabourCostInr: number;
  costPerEmployeeInr: number;
}

export interface LabourDashboardData {
  isDemonstrationData: true;
  demonstrationNotice: string;
  kpis: LabourKpis;
  shiftDistribution: ShiftDistributionItem[];
  departmentProductivity: DepartmentProductivityItem[];
  labourCostBreakdown: LabourCostItem[];
  monthlyProductivity: MonthlyProductivityPoint[];
}

const BASE_SHIFTS: ShiftDistributionItem[] = [
  {
    shift: 'Morning',
    hoursLabel: '06:00 – 14:00',
    employees: 74,
    percentage: 46.25,
    attendanceRate: 96.2,
    avgProductivity: 89.4,
    monthlyCostInr: 1920000,
  },
  {
    shift: 'Afternoon',
    hoursLabel: '14:00 – 22:00',
    employees: 54,
    percentage: 33.75,
    attendanceRate: 94.1,
    avgProductivity: 86.5,
    monthlyCostInr: 1410000,
  },
  {
    shift: 'Night',
    hoursLabel: '22:00 – 06:00',
    employees: 32,
    percentage: 20.0,
    attendanceRate: 91.8,
    avgProductivity: 83.2,
    monthlyCostInr: 950000,
  },
];

const BASE_DEPARTMENTS: DepartmentProductivityItem[] = [
  {
    department: 'Production',
    employees: 64,
    productivityPct: 88.4,
    targetPct: 85,
    overtimeHours: 142,
    unitOutputLabel: '42.5 units/hr',
    shiftBreakdown: { Morning: 90.5, Afternoon: 87.9, Night: 84.8 },
  },
  {
    department: 'Packaging',
    employees: 40,
    productivityPct: 91.2,
    targetPct: 86,
    overtimeHours: 78,
    unitOutputLabel: '56.0 packs/hr',
    shiftBreakdown: { Morning: 93.0, Afternoon: 90.4, Night: 87.5 },
  },
  {
    department: 'Quality Control',
    employees: 30,
    productivityPct: 85.6,
    targetPct: 85,
    overtimeHours: 46,
    unitOutputLabel: '98.2% pass rate',
    shiftBreakdown: { Morning: 87.4, Afternoon: 85.0, Night: 82.1 },
  },
  {
    department: 'Maintenance',
    employees: 26,
    productivityPct: 79.8,
    targetPct: 82,
    overtimeHours: 114,
    unitOutputLabel: '92.4% uptime',
    shiftBreakdown: { Morning: 82.6, Afternoon: 79.1, Night: 75.4 },
  },
];

const BASE_COSTS: Array<Omit<LabourCostItem, 'percentage'>> = [
  {
    category: 'Salaries',
    amountInr: 2940000,
    note: 'Base monthly wages across 160 plant & shift staff',
  },
  {
    category: 'Overtime',
    amountInr: 620000,
    note: '1.5x shift extension hours in Production & Maintenance',
  },
  {
    category: 'Bonuses',
    amountInr: 450000,
    note: 'Output-linked & zero-defect shift incentives',
  },
  {
    category: 'Other Expenses',
    amountInr: 270000,
    note: 'Safety PPE, canteen, night transport & training',
  },
];

const RAW_MONTHLY: Array<{ month: string; prod: number; target: number; att: number }> = [
  { month: 'Jan', prod: 81.5, target: 84, att: 92.1 },
  { month: 'Feb', prod: 82.8, target: 84, att: 93.0 },
  { month: 'Mar', prod: 84.9, target: 84, att: 93.8 },
  { month: 'Apr', prod: 83.2, target: 85, att: 92.9 },
  { month: 'May', prod: 80.6, target: 85, att: 91.4 },
  { month: 'Jun', prod: 83.4, target: 85, att: 93.2 },
  { month: 'Jul', prod: 85.1, target: 85, att: 94.0 },
  { month: 'Aug', prod: 86.3, target: 85, att: 94.4 },
  { month: 'Sep', prod: 88.7, target: 86, att: 95.3 },
  { month: 'Oct', prod: 90.2, target: 86, att: 96.1 },
  { month: 'Nov', prod: 88.9, target: 86, att: 95.0 },
  { month: 'Dec', prod: 87.2, target: 86, att: 94.6 },
];

export function getLabourDashboardData(
  shiftFilter: ShiftFilter = 'All'
): LabourDashboardData {
  const totalCostAll = BASE_COSTS.reduce((s, c) => s + c.amountInr, 0);
  const totalEmployeesAll = BASE_SHIFTS.reduce((s, sh) => s + sh.employees, 0);

  const selectedShift =
    shiftFilter === 'All'
      ? null
      : BASE_SHIFTS.find((s) => s.shift === shiftFilter) ?? null;

  const costRatio = selectedShift
    ? selectedShift.monthlyCostInr / totalCostAll
    : 1;

  const labourCostBreakdown: LabourCostItem[] = BASE_COSTS.map((c) => {
    const scaled = Math.round(c.amountInr * costRatio);
    return {
      ...c,
      amountInr: scaled,
      percentage: Number(((c.amountInr / totalCostAll) * 100).toFixed(1)),
    };
  });

  const departmentProductivity: DepartmentProductivityItem[] =
    BASE_DEPARTMENTS.map((dept) => {
      if (!selectedShift) return dept;
      const empRatio = selectedShift.employees / totalEmployeesAll;
      return {
        ...dept,
        employees: Math.max(1, Math.round(dept.employees * empRatio)),
        productivityPct: dept.shiftBreakdown[selectedShift.shift],
      };
    });

  const totalEmployees = selectedShift
    ? selectedShift.employees
    : totalEmployeesAll;

  const attendanceRatePct = selectedShift
    ? selectedShift.attendanceRate
    : Number(
        (
          BASE_SHIFTS.reduce(
            (s, sh) => s + sh.attendanceRate * sh.employees,
            0
          ) / totalEmployeesAll
        ).toFixed(1)
      );

  const avgProductivityPct = selectedShift
    ? selectedShift.avgProductivity
    : Number(
        (
          BASE_DEPARTMENTS.reduce(
            (s, d) => s + d.productivityPct * d.employees,
            0
          ) / totalEmployeesAll
        ).toFixed(1)
      );

  const totalLabourCostInr = selectedShift
    ? selectedShift.monthlyCostInr
    : totalCostAll;

  const monthlyOffset =
    shiftFilter === 'Morning'
      ? 1.8
      : shiftFilter === 'Afternoon'
        ? -0.4
        : shiftFilter === 'Night'
          ? -3.2
          : 0;

  const monthlyProductivity: MonthlyProductivityPoint[] = RAW_MONTHLY.map(
    (m, idx) => {
      const val = Number((m.prod + monthlyOffset).toFixed(1));
      const prevVal =
        idx === 0
          ? val
          : Number((RAW_MONTHLY[idx - 1].prod + monthlyOffset).toFixed(1));
      return {
        month: m.month,
        productivityPct: val,
        targetPct: m.target,
        attendancePct: Number((m.att + monthlyOffset * 0.4).toFixed(1)),
        deltaFromPrevPct: Number((val - prevVal).toFixed(1)),
      };
    }
  );

  return {
    isDemonstrationData: true,
    demonstrationNotice:
      'Demonstration sample data — illustrative plant, shift, and wage figures, not actual company records.',
    kpis: {
      totalEmployees,
      attendanceRatePct,
      avgProductivityPct,
      totalLabourCostInr,
      costPerEmployeeInr: Math.round(totalLabourCostInr / totalEmployees),
    },
    shiftDistribution: BASE_SHIFTS,
    departmentProductivity,
    labourCostBreakdown,
    monthlyProductivity,
  };
}
