'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Users,
  X,
  Activity,
  ShieldCheck,
  FileText,
  Settings,
} from 'lucide-react';

const navItems = [
  {
    href: '/super-admin/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    href: '/super-admin/hospitals',
    label: 'Hospitals',
    icon: Building2,
  },
  {
    href: '/super-admin/users',
    label: 'Users',
    icon: Users,
  },
];

function Navigation({ collapsed = false, onNavigate }) {
  const pathname = usePathname();

  return (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={`group relative flex items-center py-2.5 text-sm transition-all duration-150 ${
              collapsed
                ? 'justify-center px-2 rounded-xl'
                : 'justify-between px-3.5 rounded-r-xl'
            } ${
              isActive
                ? 'bg-blue-50/90 text-blue-700 font-semibold border-l-4 border-blue-600 -ml-3 pl-[14px]'
                : 'text-slate-700 font-medium hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span className={`flex items-center ${collapsed ? '' : 'gap-3'}`}>
              <Icon
                className={`h-[18px] w-[18px] transition-colors ${
                  isActive
                    ? 'text-blue-600'
                    : 'text-blue-600/90 group-hover:text-blue-700'
                }`}
              />
              {!collapsed && <span>{item.label}</span>}
            </span>

            {!collapsed && (
              <ChevronRight
                className={`h-3.5 w-3.5 transition-colors ${
                  isActive
                    ? 'text-blue-600'
                    : 'text-slate-300 group-hover:text-slate-400'
                }`}
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export default function SuperAdminSidebar({
  isOpen,
  isCollapsed,
  onClose,
  onToggle,
  userName,
}) {
  const safeUserName =
    typeof userName === 'string'
      ? userName
      : typeof userName === 'object'
      ? userName?.name || 'Super Admin'
      : 'Super Admin';

  const initials = String(safeUserName)
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'SA';

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-slate-200/80 bg-white px-3 py-4 transition-[width] duration-300 xl:flex ${
          isCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {/* Brand & Toggle Header */}
        <div
          className={`mb-6 flex items-center ${
            isCollapsed ? 'justify-center' : 'justify-between gap-2 px-1'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
              <Activity className="h-5 w-5 stroke-[2.2]" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-slate-900 tracking-tight">
                  CareSync
                </p>
                <p className="text-[11px] font-medium text-blue-600">
                  Super Admin
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggle}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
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
            isCollapsed ? 'flex justify-center p-2' : ''
          }`}
        >
          {isCollapsed ? (
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white shadow-2xs"
              title={safeUserName}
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
                  {safeUserName}
                </p>
                <p className="truncate text-[11px] text-blue-600 font-medium">
                  Administrator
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
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        } xl:hidden`}
        onClick={onClose}
      />

      {/* Mobile Drawer Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-72 flex-col border-r border-slate-200 bg-white px-4 py-5 shadow-2xl transition-transform duration-300 xl:hidden ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">CareSync</p>
              <p className="text-xs font-medium text-blue-600">Super Admin</p>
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
              <p className="text-xs font-bold text-slate-900">
                {safeUserName}
              </p>
              <p className="text-[11px] font-medium text-blue-600">
                Organization Owner
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
