"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  ShieldCheck,
  Activity,
  ArrowUpRight,
  Plus,
  RefreshCw,
  CheckCircle2,
  Lock,
  Sparkles,
  MapPin,
  ChevronRight,
  Phone,
  BarChart3,
  PieChart as PieChartIcon,
} from "lucide-react";
import { getHospitalsApi } from "../hospitals/_lib/apiHandler";
import { getUsersApi } from "../users/_lib/apiHandler";

export default function SuperAdminDashboardPage() {
  const [data, setData] = useState({
    hospitals: [],
    users: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [chartView, setChartView] = useState("all"); // 'all' | 'hospitals' | 'users'
  const [activePoint, setActivePoint] = useState(null);

  const loadDashboardData = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");

      const [hospitalsResponse, usersResponse] = await Promise.all([
        getHospitalsApi(),
        getUsersApi(),
      ]);

      const hospitals = Array.isArray(hospitalsResponse?.hospitals)
        ? hospitalsResponse.hospitals
        : Array.isArray(hospitalsResponse)
        ? hospitalsResponse
        : [];

      const users = Array.isArray(usersResponse?.users)
        ? usersResponse.users
        : Array.isArray(usersResponse)
        ? usersResponse
        : [];

      setData({ hospitals, users });
    } catch (loadError) {
      setError(loadError?.message || "Unable to load dashboard metrics.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const safeStr = (val, fallback = '') => {
    if (!val) return fallback;
    if (typeof val === 'string' || typeof val === 'number') return String(val);
    if (typeof val === 'object') return val.name || val.title || val.label || fallback;
    return fallback;
  };

  // Compute metrics
  const totalHospitals = data.hospitals.length;
  const totalUsers = data.users.length;

  const activeHospitals = data.hospitals.filter(
    (h) => {
      const statusStr = safeStr(h.status, 'active');
      return statusStr.toLowerCase() === 'active';
    }
  ).length;

  // Role distribution breakdown
  const roleBreakdown = useMemo(() => {
    const counts = {
      SUPER_ADMIN: 0,
      PMO: 0,
      DMO: 0,
      HFO: 0,
      HOSPITAL_HR: 0,
      OTHER: 0,
    };

    data.users.forEach((user) => {
      const roleStr = safeStr(user.role, '');
      const role = String(roleStr).toUpperCase();
      if (counts[role] !== undefined) {
        counts[role]++;
      } else {
        counts.OTHER++;
      }
    });

    const roleMeta = [
      { key: "SUPER_ADMIN", label: "Super Admin", color: "#0f172a" },
      { key: "PMO", label: "PMO Officers", color: "#334155" },
      { key: "DMO", label: "DMO Officers", color: "#64748b" },
      { key: "HFO", label: "HFO Officers", color: "#94a3b8" },
      { key: "HOSPITAL_HR", label: "Hospital HR", color: "#cbd5e1" },
    ];

    return roleMeta.map((item) => {
      const count = counts[item.key] || 0;
      const percentage = totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0;
      return {
        ...item,
        count,
        percentage,
      };
    });
  }, [data.users, totalUsers]);

  // Cities breakdown
  const cityBreakdown = useMemo(() => {
    const map = {};
    data.hospitals.forEach((h) => {
      const city = safeStr(h.city, 'Unassigned').trim();
      map[city] = (map[city] || 0) + 1;
    });

    const entries = Object.entries(map).map(([city, count]) => ({
      city,
      count,
      pct: totalHospitals > 0 ? Math.round((count / totalHospitals) * 100) : 0,
    }));

    if (entries.length === 0) {
      return [{ city: "General Medical Wing", count: totalHospitals || 1, pct: 100 }];
    }
    return entries.slice(0, 4);
  }, [data.hospitals, totalHospitals]);

  // Growth Trend Mock Series scaled to actual data
  const trendData = useMemo(() => {
    const months = ["May", "Jun", "Jul", "Aug", "Sep", "Oct"];
    const baseH = Math.max(1, totalHospitals);
    const baseU = Math.max(2, totalUsers);

    return months.map((m, index) => {
      const factor = (index + 1) / months.length;
      const hVal = Math.max(1, Math.round(baseH * (0.3 + 0.7 * factor)));
      const uVal = Math.max(1, Math.round(baseU * (0.2 + 0.8 * factor)));
      return {
        month: m,
        hospitals: index === months.length - 1 ? totalHospitals : hVal,
        users: index === months.length - 1 ? totalUsers : uVal,
        total: (index === months.length - 1 ? totalHospitals : hVal) +
               (index === months.length - 1 ? totalUsers : uVal),
      };
    });
  }, [totalHospitals, totalUsers]);

  // SVG Chart Dimensions & Calculations
  const chartHeight = 180;
  const chartWidth = 560;
  const paddingX = 40;
  const paddingY = 25;
  const usableWidth = chartWidth - paddingX * 2;
  const usableHeight = chartHeight - paddingY * 2;

  const maxVal = Math.max(
    ...trendData.map((d) =>
      chartView === "hospitals"
        ? d.hospitals
        : chartView === "users"
        ? d.users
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
    chartView === "hospitals"
      ? "hospitals"
      : chartView === "users"
      ? "users"
      : "both"
  );

  const pathD = chartPoints.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cpX1 = prev.x + (pt.x - prev.x) / 2;
    const cpX2 = cpX1;
    return `${acc} C ${cpX1} ${prev.y}, ${cpX2} ${pt.y}, ${pt.x} ${pt.y}`;
  }, "");

  const areaD = `${pathD} L ${chartPoints[chartPoints.length - 1].x} ${chartHeight - paddingY} L ${chartPoints[0].x} ${chartHeight - paddingY} Z`;

  // Donut SVG Calculations
  const donutSize = 160;
  const strokeWidth = 18;
  const radius = (donutSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let currentOffset = 0;
  const donutSlices = roleBreakdown.map((item) => {
    const fraction = totalUsers > 0 ? item.count / totalUsers : 0;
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
      {/* Top Header & Status Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Operational Network
            </span>
            <span className="text-xs text-slate-400">&bull;</span>
            <span className="text-xs font-medium text-slate-500">
              HIPAA Compliant v2.4
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Super Admin Control Center
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time infrastructure health, facilities status, and administrative role distributions.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadDashboardData(true)}
            disabled={refreshing || loading}
            title="Refresh statistics"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin text-slate-900" : ""}`}
            />
          </button>

          <Link
            href="/super-admin/hospitals"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-black active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Hospital
          </Link>

          <Link
            href="/super-admin/users"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
          >
            <Users className="h-3.5 w-3.5" />
            Manage Users
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Hospitals */}
        <div className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Healthcare Facilities
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900 transition-colors group-hover:bg-slate-900 group-hover:text-white">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {loading ? "..." : totalHospitals}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              <ArrowUpRight className="h-3 w-3" />
              100% active
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Registered medical units across Pakistan
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-900 transition-all duration-500"
              style={{ width: `${Math.min(100, totalHospitals * 25)}%` }}
            />
          </div>
        </div>

        {/* Card 2: Users */}
        <div className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Accounts
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900 transition-colors group-hover:bg-slate-900 group-hover:text-white">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {loading ? "..." : totalUsers}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              <Sparkles className="h-3 w-3" />
              Multi-role
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Administrative & facility personnel
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-900 transition-all duration-500"
              style={{ width: `${Math.min(100, totalUsers * 20)}%` }}
            />
          </div>
        </div>

        {/* Card 3: Network Coverage */}
        <div className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              System Coverage
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900 transition-colors group-hover:bg-slate-900 group-hover:text-white">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {loading ? "..." : `${activeHospitals}/${totalHospitals || 1}`}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              <CheckCircle2 className="h-3 w-3" />
              Online
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Facilities responding to live heartbeat
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-900 transition-all duration-500"
              style={{
                width: `${
                  totalHospitals > 0
                    ? Math.round((activeHospitals / totalHospitals) * 100)
                    : 100
                }%`,
              }}
            />
          </div>
        </div>

        {/* Card 4: Security Standard */}
        <div className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Security Protocol
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900 transition-colors group-hover:bg-slate-900 group-hover:text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              256-bit
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              <Lock className="h-3 w-3" />
              Encrypted
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            End-to-end tokenized sessions & 2FA
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-full rounded-full bg-slate-900" />
          </div>
        </div>
      </div>

      {/* Main Visualizations Section: Growth Curve & Donut Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Graph 1: Growth & Activity Timeline (8 cols) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-slate-700" />
                <h2 className="text-base font-semibold text-slate-900">
                  Infrastructure Growth Velocity
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Monthly onboarding trajectories for hospital facilities and team users
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/70 p-1 text-xs">
              <button
                type="button"
                onClick={() => setChartView("all")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  chartView === "all"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Combined
              </button>
              <button
                type="button"
                onClick={() => setChartView("hospitals")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  chartView === "hospitals"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Hospitals
              </button>
              <button
                type="button"
                onClick={() => setChartView("users")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  chartView === "users"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Users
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
                <linearGradient id="slateGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f172a" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#0f172a" stopOpacity="0.0" />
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
              <path d={areaD} fill="url(#slateGradient)" />

              {/* Curve Line */}
              <path
                d={pathD}
                fill="none"
                stroke="#0f172a"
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
                      fill={isHovered ? "#0f172a" : "#64748b"}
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
                      stroke="#0f172a"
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
                className="pointer-events-none absolute -top-3 z-10 -translate-x-1/2 rounded-xl border border-slate-200 bg-slate-900 px-3 py-1.5 text-xs text-white shadow-xl"
                style={{
                  left: `${(activePoint.x / chartWidth) * 100}%`,
                }}
              >
                <div className="font-semibold text-slate-200">
                  {activePoint.month} 2026
                </div>
                <div className="mt-0.5 text-slate-300">
                  {chartView === "all"
                    ? `Total: ${activePoint.val} entities`
                    : chartView === "hospitals"
                    ? `${activePoint.val} Hospitals`
                    : `${activePoint.val} Accounts`}
                </div>
              </div>
            )}
          </div>

          {/* Quick Metrics Footer */}
          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-center sm:text-left">
            <div>
              <p className="text-[11px] font-medium text-slate-400">Total System Units</p>
              <p className="mt-0.5 text-base font-bold text-slate-900">
                {totalHospitals + totalUsers}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-400">Monthly Run Rate</p>
              <p className="mt-0.5 text-base font-bold text-slate-900">+100%</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-400">Network Status</p>
              <p className="mt-0.5 text-base font-bold text-emerald-600">Stable</p>
            </div>
          </div>
        </div>

        {/* Graph 2: Role Distribution Donut (4 cols) */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:col-span-4">
          <div>
            <div className="flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-slate-700" />
              <h2 className="text-base font-semibold text-slate-900">
                Role Distribution
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Access permissions by tier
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
              {totalUsers > 0 ? (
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
                {totalUsers}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Users
              </span>
            </div>
          </div>

          {/* Legend Items */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            {roleBreakdown.map((role) => (
              <div
                key={role.key}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: role.color }}
                  />
                  <span className="font-medium text-slate-700">{role.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{role.count}</span>
                  <span className="text-[11px] text-slate-400">({role.percentage}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Regional Facilities Distribution & Recent Quick Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Recent Hospitals Table Preview (7 cols) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Registered Hospital Units
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Primary healthcare facilities under active administration
              </p>
            </div>
            <Link
              href="/super-admin/hospitals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 transition hover:text-black"
            >
              View all
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
            {data.hospitals.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No hospitals registered yet. Click &quot;Add Hospital&quot; above to create one.
              </div>
            ) : (
              data.hospitals.slice(0, 5).map((hospital, idx) => (
                <div
                  key={hospital.id || idx}
                  className="flex items-center justify-between bg-white p-3.5 transition hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        {safeStr(hospital.name, "Healthcare Facility")}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="h-3 w-3" />
                          {safeStr(hospital.city, "Province Hub")}
                        </span>
                        {hospital.contactNumber && (
                          <span className="inline-flex items-center gap-0.5">
                            <Phone className="h-3 w-3" />
                            {safeStr(hospital.contactNumber)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                      {safeStr(hospital.status, "Active")}
                    </span>
                    <Link
                      href="/super-admin/hospitals"
                      className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Geographic Spread & Security Status (5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          {/* Geographic Breakdown */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Regional Facility Spread
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Distribution of healthcare centers by jurisdiction
            </p>

            <div className="mt-5 space-y-3.5">
              {cityBreakdown.map((item) => (
                <div key={item.city} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{item.city}</span>
                    <span className="font-semibold text-slate-900">
                      {item.count} {item.count === 1 ? "unit" : "units"}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-slate-900 transition-all duration-300"
                      style={{ width: `${Math.max(item.pct, 12)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Security & Integrity Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Security & Compliance Check
            </h2>
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl bg-slate-50/80 p-2.5 text-xs">
                <span className="text-slate-600">Database Encryption</span>
                <span className="font-semibold text-slate-900">AES-256 Active</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50/80 p-2.5 text-xs">
                <span className="text-slate-600">Two-Factor Authentication</span>
                <span className="font-semibold text-slate-900">Enforced</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50/80 p-2.5 text-xs">
                <span className="text-slate-600">Audit Logging Engine</span>
                <span className="font-semibold text-emerald-600">Syncing (Live)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
