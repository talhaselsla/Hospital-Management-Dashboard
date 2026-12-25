"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Building2,
  Search,
  MessageSquare,
  Globe,
  User,
  SlidersHorizontal,
  Keyboard,
  HelpCircle,
  Lock,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { getCurrentUser } from "../_lib/apiHandler";

const safeStr = (val, fallback = "") => {
  if (!val) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val);
  if (typeof val === "object") return val.name || val.title || val.label || val.role || val.email || fallback;
  return fallback;
};

export default function Navbar({ onMenuClick }) {
  const router = useRouter();
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const profileRef = useRef(null);
  const { accessToken, user, updateUser, logoutUser } = useAuthStore();

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const loadCurrentUser = async () => {
      if (!accessToken) return;
      try {
        const currentUser = await getCurrentUser();
        if (currentUser) {
          updateUser(currentUser);
        }
      } catch {
        // Keep cached user if request fails
      }
    };

    loadCurrentUser();
  }, [accessToken, updateUser]);

  const rawName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.name ||
    "Hospital Staff";
  const fullName = safeStr(rawName, "Hospital Staff");

  const hospitalRaw =
    user?.hospitalAssignments?.[0]?.hospital ||
    user?.hospital ||
    "General Hospital";
  const hospitalName = safeStr(hospitalRaw, "General Hospital");

  const rawRole =
    user?.hospitalAssignments?.[0]?.role || user?.role || "Medical Officer";
  const roleName = safeStr(rawRole, "Medical Officer");

  const displayEmail = safeStr(user?.email, "staff@hospital.gov.pk");

  const initials = String(fullName)
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "HS";

  const handleLogout = () => {
    logoutUser();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white px-4 py-2.5 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        {/* Left Section: Mobile Menu & Hospital Facility Selector */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 xl:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Facility / Center Selector Pill */}
          <div className="hidden sm:flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 shadow-2xs hover:bg-slate-50 transition cursor-pointer">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-slate-900 leading-tight truncate max-w-44">
                {hospitalName}
              </p>
              <p className="text-[10px] font-medium text-slate-500 leading-tight">
                Active Medical Center
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 ml-1" />
          </div>
        </div>

        {/* Center: Global Search Bar with Ctrl + K */}
        <div className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="flex w-full items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 py-1.5 transition focus-within:bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
            <Search className="h-4 w-4 text-blue-600 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patients, checkups, admissions, records..."
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 outline-none"
            />
            <kbd className="hidden sm:inline-flex items-center rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 shadow-2xs">
              Ctrl + K
            </kbd>
          </div>
        </div>

        {/* Right Section: Messages, Notifications, Language, Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Messages Icon with badge count 3 */}
          <button
            type="button"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl text-blue-600 transition hover:bg-blue-50"
            aria-label="Messages"
          >
            <MessageSquare className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-xs">
              3
            </span>
          </button>

          {/* Notifications Bell with badge count 5 */}
          <button
            type="button"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl text-blue-600 transition hover:bg-blue-50"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-xs">
              5
            </span>
          </button>

          {/* Language Selector */}
          <button
            type="button"
            className="hidden sm:flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Globe className="h-4 w-4 text-blue-600" />
            <span>EN</span>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </button>

          {/* Profile Trigger Button & Dropdown */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-1.5 pr-2.5 text-left transition hover:bg-blue-100/70 hover:border-blue-200"
              aria-expanded={profileOpen}
              aria-label="Open profile menu"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white shadow-2xs">
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-slate-900 leading-tight truncate max-w-36">
                  {fullName}
                </p>
                <p className="text-[10px] font-medium text-blue-600 leading-tight">
                  {roleName}
                </p>
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 text-blue-600 transition-transform duration-200 ${
                  profileOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Profile Dropdown Menu */}
            {profileOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-76 sm:w-80 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xl shadow-slate-300/50">
                {/* Header User Card */}
                <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-sm font-bold text-white shadow-xs">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {fullName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {displayEmail}
                    </p>
                  </div>
                </div>

                {/* Role & Center Info Box */}
                <div className="mt-3 rounded-xl bg-slate-50/80 p-2.5 border border-slate-100">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Current role
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">
                      {roleName}
                    </p>
                  </div>

                  <div className="mt-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Current hospital
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 font-medium truncate">
                      {hospitalName}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="mt-2 flex w-full items-center justify-between pt-1.5 border-t border-slate-200/60 text-xs font-semibold text-blue-600 hover:text-blue-700 transition"
                  >
                    <span>Facility settings</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Console Mode Badge */}
                <div className="mt-2.5 px-2 py-1.5 flex items-center justify-between text-xs border-b border-slate-100 pb-2.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Access Level
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Clinical Operations Portal
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Active
                  </span>
                </div>

                {/* Navigation Menu Links with Blue Icons */}
                <div className="mt-2 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-blue-50/70 hover:text-blue-700"
                  >
                    <User className="h-4 w-4 text-blue-600" />
                    <span>My Account</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-blue-50/70 hover:text-blue-700"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-blue-600" />
                    <span>Preferences</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-blue-50/70 hover:text-blue-700"
                  >
                    <Keyboard className="h-4 w-4 text-blue-600" />
                    <span>Keyboard Shortcuts</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-blue-50/70 hover:text-blue-700"
                  >
                    <HelpCircle className="h-4 w-4 text-blue-600" />
                    <span>Help & Support</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-blue-50/70 hover:text-blue-700"
                  >
                    <Lock className="h-4 w-4 text-blue-600" />
                    <span>Change Password</span>
                  </button>
                </div>

                {/* Sign Out Action Button */}
                <div className="mt-2 border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}