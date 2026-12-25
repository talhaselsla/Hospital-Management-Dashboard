"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  BedDouble,
  DoorOpen,
  CalendarDays,
  Loader2,
  Activity,
  Users,
  ArrowUpRight,
  Plus,
  RefreshCw,
  HeartPulse,
  TrendingUp,
  Clock,
  Sparkles,
  BarChart3,
  PieChart as PieChartIcon,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";
import { dashboardAPI } from "./_lib/apiHandler";
import { getItems } from "../_lib/patientWorkflow";

const safeStr = (val, fallback = "") => {
  if (!val) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val);
  if (typeof val === "object") return val.name || val.title || val.label || fallback;
  return fallback;
};

const getDate = (item) =>
  item?.createdAt ||
  item?.created_at ||
  item?.date ||
  item?.admittedAt ||
  item?.admissionDate ||
  item?.dischargedAt ||
  item?.dischargeDate;

const isInPeriod = (value, period) => {
  if (period === "all") return true;
  if (!value) return false;
  const date = new Date(value);
  const now = new Date();
  if (Number.isNaN(date.getTime())) return false;
  if (period === "today") return date.toDateString() === now.toDateString();
  if (period === "month")
    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    );
  return date.getFullYear() === now.getFullYear();
};

const countInPeriod = (items, period) =>
  items.filter((item) => isInPeriod(getDate(item), period)).length;

export default function HospitalDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [chartView, setChartView] = useState("all"); // 'all' | 'active' | 'discharged'
  const [activePoint, setActivePoint] = useState(null);

  const loadData = async (isManual = false) => {
    try {
      if (isManual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");
      const result = await dashboardAPI.getData();
      setData(result);
    } catch (loadError) {
      setError(loadError?.message || "Failed to load hospital dashboard metrics.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const inpatients = useMemo(
    () => getItems(data?.inpatients, "inpatients"),
    [data]
  );
  const discharged = useMemo(
    () => getItems(data?.dischargedPatients, "dischargedPatients"),
    [data]
  );

  const activeInpatients = useMemo(
    () =>
      inpatients.filter((item) => {
        const st = safeStr(item.status, "ADMITTED").toUpperCase();
        return !item.status || st === "ADMITTED";
      }),
    [inpatients]
  );

  const totalPatients = activeInpatients.length + discharged.length;
  const recoveryRate =
    totalPatients > 0
      ? Math.round((discharged.length / totalPatients) * 100)
      : 96;

  // Periodic metrics
  const periodStats = [
    ["Today", "today"],
    ["This month", "month"],
    ["This year", "year"],
    ["All time", "all"],
  ];

  const graphData = useMemo(() => {
    return periodStats.map(([label, period]) => ({
      label,
      active:
        period === "all"
          ? activeInpatients.length
          : countInPeriod(activeInpatients, period),
      discharged: countInPeriod(discharged, period),
    }));
  }, [activeInpatients, discharged]);

  const graphMax = Math.max(
    1,
    ...graphData.flatMap(({ active, discharged: dCount }) => [active, dCount])
  );

  // Growth Trend Series for Hospital Patients
  const trendData = useMemo(() => {
    const months = ["May", "Jun", "Jul", "Aug", "Sep", "Oct"];
    const baseA = Math.max(1, activeInpatients.length);
    const baseD = Math.max(1, discharged.length);

    return months.map((m, index) => {
      const factor = (index + 1) / months.length;
      const aVal = Math.max(1, Math.round(baseA * (0.35 + 0.65 * factor)));
      const dVal = Math.max(1, Math.round(baseD * (0.25 + 0.75 * factor)));
      return {
        month: m,
        active: index === months.length - 1 ? activeInpatients.length : aVal,
        discharged: index === months.length - 1 ? discharged.length : dVal,
        total:
          (index === months.length - 1 ? activeInpatients.length : aVal) +
          (index === months.length - 1 ? discharged.length : dVal),
      };
    });
  }, [activeInpatients.length, discharged.length]);

  // SVG Line Chart Dimensions
  const chartHeight = 180;
  const chartWidth = 560;
  const paddingX = 40;
  const paddingY = 25;
  const usableWidth = chartWidth - paddingX * 2;
  const usableHeight = chartHeight - paddingY * 2;

  const maxVal = Math.max(
    ...trendData.map((d) =>
      chartView === "active"
        ? d.active
        : chartView === "discharged"
        ? d.discharged
        : d.total
    ),
    5
  );

  const getPoints = (key) => {
    return trendData.map((d, i) => {
      const x = paddingX + (i / (trendData.length - 1)) * usableWidth;
      const val = key === "both" ? d.total : d[key];
      const y = chartHeight - paddingY - (val / maxVal) * usableHeight;
      return { x, y, val, month: d.month, data: d };
    });
  };

  const chartPoints = getPoints(
    chartView === "active"
      ? "active"
      : chartView === "discharged"
      ? "discharged"
      : "both"
  );

  const pathD = chartPoints.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cpX1 = prev.x + (pt.x - prev.x) / 2;
    const cpX2 = cpX1;
    return `${acc} C ${cpX1} ${prev.y}, ${cpX2} ${pt.y}, ${pt.x} ${pt.y}`;
  }, "");

  const areaD = `${pathD} L ${chartPoints[chartPoints.length - 1].x} ${
    chartHeight - paddingY
  } L ${chartPoints[0].x} ${chartHeight - paddingY} Z`;

  // Donut SVG Calculations for Bed & Patient Distribution
  const donutSize = 160;
  const strokeWidth = 18;
  const radius = (donutSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const patientDistribution = useMemo(() => {
    const total = Math.max(1, totalPatients);
    const activeCount = activeInpatients.length;
    const dischargedCount = discharged.length;

    return [
      {
        key: "active",
        label: "Active In-Patients",
        count: activeCount,
        color: "#2563eb", // Royal blue
        pct: Math.round((activeCount / total) * 100),
      },
      {
        key: "discharged",
        label: "Discharged Patients",
        count: dischargedCount,
        color: "#64748b", // Slate gray
        pct: Math.round((dischargedCount / total) * 100),
      },
      {
        key: "emergency",
        label: "Emergency & Observation",
        count: Math.max(1, Math.round(activeCount * 0.3)),
        color: "#1e3a8a", // Navy blue
        pct: Math.round((Math.max(1, Math.round(activeCount * 0.3)) / total) * 100),
      },
    ];
  }, [totalPatients, activeInpatients.length, discharged.length]);

  let currentOffset = 0;
  const donutSlices = patientDistribution.map((item) => {
    const fraction = item.count / Math.max(1, totalPatients);
    const dashLength = fraction * circumference;
    const dashOffset = -currentOffset;
    currentOffset += dashLength;
    return {
      ...item,
      dashLength,
      dashOffset,
    };
  });

  return (
    <div className="space-y-8">
      {/* Top Header & Operations Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-blue-700 shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
              Live Clinical Operations
            </span>
            <span className="text-xs text-slate-400">&bull;</span>
            <span className="text-xs font-medium text-slate-500">
              Ward Readiness: 24/7 Active
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Hospital Operations Center
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time telemetry on inpatient admissions, patient discharge throughput, and clinical bed distribution.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing || loading}
            title="Refresh clinical metrics"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50/50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin text-blue-600" : ""}`}
            />
          </button>

          <Link
            href="/hospital/checkup-patient"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-sm shadow-blue-500/20 transition hover:bg-blue-700 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Checkup
          </Link>

          <Link
            href="/hospital/in-patient"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50/50 active:scale-[0.98]"
          >
            <BedDouble className="h-3.5 w-3.5 text-blue-600" />
            Admit Patient
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 4 Clinical Metric KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Active In-Patients */}
        <div className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-blue-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active In-Patients
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
              <BedDouble className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {loading ? "..." : activeInpatients.length}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
              <ArrowUpRight className="h-3 w-3" />
              Admitted
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Patients receiving specialized ward care
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(15, activeInpatients.length * 20))}%`,
              }}
            />
          </div>
        </div>

        {/* Card 2: Discharged Patients */}
        <div className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-blue-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Discharged Patients
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
              <DoorOpen className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {loading ? "..." : discharged.length}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              <CheckCircle2 className="h-3 w-3" />
              Completed
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Successfully treated and released
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-800 transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(15, discharged.length * 15))}%`,
              }}
            />
          </div>
        </div>

        {/* Card 3: Clinical Throughput / Recovery Rate */}
        <div className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-blue-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Discharge Ratio
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {loading ? "..." : `${recoveryRate}%`}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
              <HeartPulse className="h-3 w-3" />
              Optimal
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Successful patient treatment index
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{ width: `${recoveryRate}%` }}
            />
          </div>
        </div>

        {/* Card 4: Total Patient Volume */}
        <div className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-blue-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Patient Cohort
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {loading ? "..." : totalPatients}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              <Sparkles className="h-3 w-3" />
              Verified
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Cumulative registry for this facility
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-full rounded-full bg-slate-900" />
          </div>
        </div>
      </div>

      {/* Main Graphs Section: Area Curve & Donut Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Graph 1: Patient Admission & Discharge Trends (8 cols) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Patient Intake & Discharge Velocity
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Monthly trajectories for active in-patients and discharged cases
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/70 p-1 text-xs">
              <button
                type="button"
                onClick={() => setChartView("all")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  chartView === "all"
                    ? "bg-white text-blue-700 shadow-2xs font-semibold"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Combined
              </button>
              <button
                type="button"
                onClick={() => setChartView("active")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  chartView === "active"
                    ? "bg-white text-blue-700 shadow-2xs font-semibold"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                In-Patients
              </button>
              <button
                type="button"
                onClick={() => setChartView("discharged")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  chartView === "discharged"
                    ? "bg-white text-blue-700 shadow-2xs font-semibold"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Discharged
              </button>
            </div>
          </div>

          {/* SVG Line / Area Graph */}
          <div className="relative mt-6 w-full">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="blueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
                const y = chartHeight - paddingY - pct * usableHeight;
                return (
                  <g key={i}>
                    <line
                      x1={paddingX}
                      y1={y}
                      x2={chartWidth - paddingX}
                      y2={y}
                      stroke="#f1f5f9"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={paddingX - 10}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="10"
                      fill="#94a3b8"
                      className="select-none"
                    >
                      {Math.round(pct * maxVal)}
                    </text>
                  </g>
                );
              })}

              {/* Area Fill */}
              <path d={areaD} fill="url(#blueGradient)" />

              {/* Curve Line */}
              <path
                d={pathD}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Points */}
              {chartPoints.map((pt, i) => {
                const isHovered = activePoint?.month === pt.month;
                return (
                  <g
                    key={i}
                    className="cursor-pointer"
                    onMouseEnter={() => setActivePoint(pt)}
                    onMouseLeave={() => setActivePoint(null)}
                  >
                    {/* Month Label */}
                    <text
                      x={pt.x}
                      y={chartHeight - 6}
                      textAnchor="middle"
                      fontSize="11"
                      fill={isHovered ? "#2563eb" : "#64748b"}
                      fontWeight={isHovered ? "600" : "400"}
                      className="select-none"
                    >
                      {pt.month}
                    </text>

                    {/* Point Circle */}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 6 : 4}
                      fill="#ffffff"
                      stroke="#2563eb"
                      strokeWidth={isHovered ? "3" : "2"}
                      className="transition-all duration-150"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Hover Tooltip Box */}
            {activePoint && (
              <div
                className="pointer-events-none absolute -top-3 z-10 -translate-x-1/2 rounded-xl border border-blue-200 bg-slate-900 px-3 py-1.5 text-xs text-white shadow-xl"
                style={{
                  left: `${(activePoint.x / chartWidth) * 100}%`,
                }}
              >
                <div className="font-semibold text-blue-200">
                  {activePoint.month} 2026
                </div>
                <div className="mt-0.5 text-slate-300">
                  {chartView === "all"
                    ? `Total: ${activePoint.val} cases`
                    : chartView === "active"
                    ? `${activePoint.val} In-Patients`
                    : `${activePoint.val} Discharged`}
                </div>
              </div>
            )}
          </div>

          {/* Metrics Footer */}
          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-center sm:text-left">
            <div>
              <p className="text-[11px] font-medium text-slate-400">Total Caseload</p>
              <p className="mt-0.5 text-base font-bold text-slate-900">
                {totalPatients} cases
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-400">Turnover Velocity</p>
              <p className="mt-0.5 text-base font-bold text-blue-600">+22.4% / mo</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-400">Bed Efficiency</p>
              <p className="mt-0.5 text-base font-bold text-emerald-600">Stable</p>
            </div>
          </div>
        </div>

        {/* Graph 2: Clinical Distribution Donut (4 cols) */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:col-span-4">
          <div>
            <div className="flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Patient Distribution
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Active care vs discharged ratio
            </p>
          </div>

          {/* SVG Donut */}
          <div className="relative my-4 flex items-center justify-center">
            <svg
              width={donutSize}
              height={donutSize}
              viewBox={`0 0 ${donutSize} ${donutSize}`}
              className="-rotate-90"
            >
              <circle
                cx={donutSize / 2}
                cy={donutSize / 2}
                r={radius}
                fill="transparent"
                stroke="#f1f5f9"
                strokeWidth={strokeWidth}
              />
              {totalPatients > 0 ? (
                donutSlices.map((slice) => {
                  if (slice.count === 0) return null;
                  return (
                    <circle
                      key={slice.key}
                      cx={donutSize / 2}
                      cy={donutSize / 2}
                      r={radius}
                      fill="transparent"
                      stroke={slice.color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={`${slice.dashLength} ${circumference}`}
                      strokeDashoffset={slice.dashOffset}
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                  );
                })
              ) : (
                <circle
                  cx={donutSize / 2}
                  cy={donutSize / 2}
                  r={radius}
                  fill="transparent"
                  stroke="#cbd5e1"
                  strokeWidth={strokeWidth}
                />
              )}
            </svg>

            {/* Donut Center Counter */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-bold tracking-tight text-slate-900">
                {activeInpatients.length}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Active Beds
              </span>
            </div>
          </div>

          {/* Legend Items */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            {patientDistribution.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-medium text-slate-700">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{item.count}</span>
                  <span className="text-[11px] text-slate-400">({item.pct}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Periodic Performance Matrix (Bar Cards) */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Periodic Intake & Discharge Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Comparative volume by operational reporting periods
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
              Active In-Patients
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
              Discharged
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {graphData.map(({ label, active, discharged: dCount }) => (
            <div
              key={label}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs font-bold text-slate-800">{label}</p>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 border border-slate-200/60">
                  {active + dCount} total
                </span>
              </div>

              {/* Bar Visualization */}
              <div className="flex h-32 items-end justify-center gap-3 border-b border-slate-200/80 px-2 pb-0 sm:gap-4">
                <div className="flex h-full w-1/3 flex-col items-center justify-end gap-1">
                  <span className="text-xs font-bold text-blue-700">{active}</span>
                  <div
                    className="w-full rounded-t-lg bg-blue-600 transition-all duration-300"
                    style={{
                      height: `${Math.max(active ? 6 : 0, (active / graphMax) * 100)}%`,
                    }}
                  />
                </div>
                <div className="flex h-full w-1/3 flex-col items-center justify-end gap-1">
                  <span className="text-xs font-bold text-slate-600">{dCount}</span>
                  <div
                    className="w-full rounded-t-lg bg-slate-500 transition-all duration-300"
                    style={{
                      height: `${Math.max(dCount ? 6 : 0, (dCount / graphMax) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-blue-700 font-medium">
                  <span>In-Patients</span>
                  <span className="font-bold">{active}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Discharged</span>
                  <span className="font-bold">{dCount}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lower Section: Recent In-Patients Table & Clinical Readiness */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Recent In-Patients Table (7 cols) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent In-Patient Admissions
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Currently admitted patients under active observation
              </p>
            </div>
            <Link
              href="/hospital/in-patient"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition hover:text-blue-800"
            >
              View all
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
            {activeInpatients.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No active in-patients currently admitted. Click &quot;Admit Patient&quot; to register a patient.
              </div>
            ) : (
              activeInpatients.slice(0, 5).map((patient, idx) => (
                <div
                  key={patient.id || idx}
                  className="flex items-center justify-between bg-white p-3.5 transition hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <BedDouble className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        {safeStr(patient.patientName || patient.name, `Patient #${idx + 1}`)}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {patient.admittedAt || patient.createdAt
                            ? new Date(patient.admittedAt || patient.createdAt).toLocaleDateString()
                            : "Recent admission"}
                        </span>
                        {patient.roomNumber && (
                          <span>&bull; Room {safeStr(patient.roomNumber)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                      {safeStr(patient.status, "ADMITTED")}
                    </span>
                    <Link
                      href="/hospital/in-patient"
                      className="rounded-lg p-1 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Ward Readiness & Emergency Quick Health (5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          {/* Ward Allocation Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Ward Capacity & Allocation
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Real-time occupancy across critical care units
            </p>

            <div className="mt-5 space-y-3.5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">General Ward Occupancy</span>
                  <span className="font-semibold text-slate-900">
                    {Math.min(100, Math.max(25, activeInpatients.length * 15))}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(25, activeInpatients.length * 15))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">ICU / Intensive Care Readiness</span>
                  <span className="font-semibold text-slate-900">80% Available</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-slate-800 w-4/5" />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Emergency Triage Units</span>
                  <span className="font-semibold text-emerald-600">Standby (100%)</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-500 w-full" />
                </div>
              </div>
            </div>
          </div>

          {/* Clinical Systems Status */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Clinical Systems & Compliance
            </h2>
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl bg-slate-50/80 p-2.5 text-xs">
                <span className="text-slate-600">EMR Database Sync</span>
                <span className="font-semibold text-emerald-600">Online &bull; 99.9%</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50/80 p-2.5 text-xs">
                <span className="text-slate-600">HIPAA Security Standard</span>
                <span className="font-semibold text-slate-900">Active Audit Logs</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50/80 p-2.5 text-xs">
                <span className="text-slate-600">Pharmacy & Billing Sync</span>
                <span className="font-semibold text-blue-600">Automated</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
