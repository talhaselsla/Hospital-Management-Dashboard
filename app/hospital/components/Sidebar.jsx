"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BedDouble,
  ClipboardPlus,
  DoorOpen,
  Activity,
  Home,
  User,
  ChevronLeft,
  ChevronRight,
  X,
  CircleDollarSign,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";

const NAV_ITEMS = [
  { label: "Home", href: "/hospital/home", icon: Home },
  { label: "Dashboard", href: "/hospital/dashboard", icon: LayoutDashboard },
  { label: "Patient", href: "/hospital/patient", icon: User },
  { label: "Checkup Patient", href: "/hospital/checkup-patient", icon: ClipboardPlus },
  { label: "In-Patient", href: "/hospital/in-patient", icon: BedDouble },
  { label: "Discharge Patient", href: "/hospital/discharge-patient", icon: DoorOpen },
  { label: "Package Rates", href: "/hospital/package-rates", icon: CircleDollarSign },
  { label: "Hospital HR", href: "/hospital/hospital-hr", icon: User },
];

const safeStr = (val, fallback = "") => {
  if (!val) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val);
  if (typeof val === "object") return val.name || val.title || val.label || fallback;
  return fallback;
};

const Navigation = ({ collapsed = false, onNavigate }) => {
  const pathname = usePathname();

  return (
    <nav className="space-y-1">
      {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            className={`group relative flex items-center py-2.5 text-sm transition-all duration-150 ${
              collapsed
                ? "justify-center px-2 rounded-xl"
                : "justify-between px-3.5 rounded-r-xl"
            } ${
              isActive
                ? "bg-blue-50/90 text-blue-700 font-semibold border-l-4 border-blue-600 -ml-3 pl-[14px]"
                : "text-slate-700 font-medium hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <span className={`flex items-center ${collapsed ? "" : "gap-3"}`}>
              <Icon
                className={`h-[18px] w-[18px] transition-colors ${
                  isActive
                    ? "text-blue-600"
                    : "text-blue-600/90 group-hover:text-blue-700"
                }`}
                strokeWidth={2}
              />
              {!collapsed && <span>{label}</span>}
            </span>

            {!collapsed && (
              <ChevronRight
                className={`h-3.5 w-3.5 transition-colors ${
                  isActive
                    ? "text-blue-600"
                    : "text-slate-300 group-hover:text-slate-400"
                }`}
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
};

export default function Sidebar({ isOpen, isCollapsed, onClose, onToggle }) {
  const user = useAuthStore((state) => state.user);

  const hospitalRaw =
    user?.hospitalAssignments?.[0]?.hospital ||
    user?.hospital ||
    "General Hospital";
  const hospitalName = safeStr(hospitalRaw, "General Hospital");

  const rawName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.name ||
    "Hospital Staff";
  const userName = safeStr(rawName, "Hospital Staff");

  const rawRole =
    user?.hospitalAssignments?.[0]?.role || user?.role || "Medical Officer";
  const roleName = safeStr(rawRole, "Medical Officer");

  const initials = String(userName)
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "HS";

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden h-screen shrink-0 flex-col overflow-hidden border-r border-slate-200/80 bg-white px-3 py-4 transition-[width] duration-300 xl:flex ${
          isCollapsed ? "w-[76px]" : "w-64"
        }`}
      >
        {/* Brand & Toggle Header */}
        <div
          className={`mb-6 flex items-center ${
            isCollapsed ? "justify-center" : "justify-between gap-2 px-1"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
              <Activity className="h-5 w-5 stroke-[2.2]" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 tracking-tight">
                  {hospitalName}
                </p>
                <p className="text-[11px] font-medium text-blue-600">
                  Patient Care System
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggle}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!isCollapsed}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto">
          <Navigation collapsed={isCollapsed} />
        </div>

        {/* Bottom User Card */}
        <div
          className={`mt-auto rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 ${
            isCollapsed ? "flex justify-center p-2" : ""
          }`}
        >
          {isCollapsed ? (
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white shadow-2xs"
              title={userName}
            >
              {initials}
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white shadow-2xs">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900">
                  {userName}
                </p>
                <p className="truncate text-[11px] font-medium text-blue-600">
                  {roleName}
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      <div
        className={`fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs transition-opacity ${
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        } xl:hidden`}
        onClick={onClose}
      />

      {/* Mobile Drawer Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-72 flex-col border-r border-slate-200 bg-white px-4 py-5 shadow-2xl transition-transform duration-300 xl:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">{hospitalName}</p>
              <p className="text-xs font-medium text-blue-600">Patient Care System</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <Navigation onNavigate={onClose} />

        <div className="mt-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-xs font-bold text-white shadow-xs">
              {initials}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">{userName}</p>
              <p className="text-[11px] font-medium text-blue-600">{roleName}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}