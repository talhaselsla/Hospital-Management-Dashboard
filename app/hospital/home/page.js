'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  Users,
  Activity,
  ArrowUpRight,
  BedDouble,
  ClipboardPlus,
  DoorOpen,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { getCurrentUser } from '../_lib/apiHandler';

const safeStr = (val, fallback = '') => {
  if (!val) return fallback;
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') return val.name || val.title || val.label || fallback;
  return fallback;
};

export default function HospitalHomePage() {
  const { accessToken, user, updateUser } = useAuthStore();

  useEffect(() => {
    if (!accessToken) return;

    getCurrentUser()
      .then((currentUser) => {
        if (currentUser) {
          updateUser(currentUser);
        }
      })
      .catch(() => {
        // Keep cached user
      });
  }, [accessToken, updateUser]);

  const hospitalAssignment = user?.hospitalAssignments?.[0];
  const hospitalRaw = hospitalAssignment?.hospital || user?.hospital || 'General Hospital';
  const hospitalName = safeStr(hospitalRaw, 'General Hospital');
  const hospitalCity = safeStr(hospitalAssignment?.hospital?.city);
  const userRole = safeStr(hospitalAssignment?.role || user?.role, 'Medical Staff');
  const userName = safeStr(
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.name,
    'User'
  );

  return (
    <div className="space-y-8">
      {/* Welcome Banner Card */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Building2 className="h-7 w-7" strokeWidth={2} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/80 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
                  Clinical Portal
                </span>
                {hospitalCity && (
                  <span className="text-xs text-slate-400">&bull; {hospitalCity}</span>
                )}
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {hospitalName}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Welcome back, <span className="font-semibold text-slate-800">{userName}</span> ({userRole}). Hospital services and telemetry are active.
              </p>
            </div>
          </div>

          <Link
            href="/hospital/dashboard"
            className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm shadow-blue-500/20 transition hover:bg-blue-700 active:scale-[0.98] sm:self-auto"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Open Live Dashboard</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Quick Access Modules Grid */}
      <div>
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          Core Hospital Workflows
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/hospital/dashboard"
            className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-bold text-slate-900 group-hover:text-blue-600 transition">
              Live Operations
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Interactive telemetry, bed distribution, and patient flow graphs.
            </p>
          </Link>

          <Link
            href="/hospital/checkup-patient"
            className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
              <ClipboardPlus className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-bold text-slate-900 group-hover:text-blue-600 transition">
              Patient Checkup
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Record clinical triage, vitals, doctor notes, and admissions.
            </p>
          </Link>

          <Link
            href="/hospital/in-patient"
            className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
              <BedDouble className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-bold text-slate-900 group-hover:text-blue-600 transition">
              In-Patient Care
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Manage admitted ward patients, bed assignments, and treatments.
            </p>
          </Link>

          <Link
            href="/hospital/discharge-patient"
            className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
              <DoorOpen className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-bold text-slate-900 group-hover:text-blue-600 transition">
              Discharge Center
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Process patient release notes, billing clearance, and final summaries.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}