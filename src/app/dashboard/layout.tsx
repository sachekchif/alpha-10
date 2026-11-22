'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  LogOut,
  Store,
  History,
  Clock,
  GraduationCap,
  Headphones,
} from 'lucide-react';

import { useAppDispatch, useAppSelector } from '@/auth/hooks/useReduxHooks';
import { clearAuth } from '@/auth/store/authSlice';
import { useLogoutMutation } from '@/auth/services/authApi';
import { hasFullAccess, getRoleLabel } from '@/auth/types/auth.types';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');

  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const token = useAppSelector((state) => state.auth.token);
  const [logoutApi] = useLogoutMutation();

  // Lock body scroll on mobile when sidebar drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  // Automatically close mobile sidebar if viewport expands to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileOpen((prev) => !prev);
    } else {
      setSidebarOpen((prev) => !prev);
    }
  };

  const isExpanded = mobileOpen || sidebarOpen;

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted =
        now.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }) +
        ' • ' +
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        });
      setCurrentTime(formatted);
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && !isAuthenticated && !token) {
      router.push('/auth/login?expired=true');
    }
  }, [isAuthenticated, token, router]);

  const userRole = user?.role;
  const fullAccess = hasFullAccess(userRole);
  const roleLabel = getRoleLabel(userRole);

  // Admin name: use real name from Redux, fallback gracefully
  const adminName = user?.name || user?.email?.split('@')[0] || 'Admin';
  // Initials from name
  const initials = adminName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const closeMobileSidebar = () => setMobileOpen(false);

  return (
    <div className="flex h-screen bg-[#f7f4f4] dark:bg-gray-900 overflow-hidden font-sans text-gray-800 dark:text-gray-200 transition-colors duration-300">

      {/* Sidebar (drawer on mobile / tablet, fixed column on desktop) */}
      <aside
        className={`bg-black border-r border-gray-800 transition-all duration-300 flex flex-col fixed inset-y-0 left-0 z-50 lg:static lg:z-20 ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        } ${sidebarOpen ? 'lg:w-64' : 'lg:w-20'} w-72 sm:w-80 shrink-0`}
      >
        <div className="h-20 flex items-center justify-between px-6 shrink-0 border-b border-gray-900/60 lg:border-b-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 h-full"
            onClick={closeMobileSidebar}
          >
            <img
              src="/assets/images/logo.png"
              alt="Alpha10 Logo"
              className={`h-8 w-auto object-contain transition-all duration-200 ${!sidebarOpen ? 'lg:pl-1' : ''}`}
            />
          </Link>
          {/* Close button inside sidebar on smaller screens */}
          <button
            type="button"
            onClick={closeMobileSidebar}
            className="lg:hidden p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-900 transition cursor-pointer"
            aria-label="Close Navigation"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto py-2 flex flex-col gap-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">

          {/* ── GENERAL — visible to SuperAdmin and Control (full access to everything) ──────── */}
          {(fullAccess || !userRole) && (
            <div className="px-4">
              {isExpanded && <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-3 px-2">General</p>}
              <nav className="flex flex-col gap-1">
                <NavItem href="/dashboard" icon={<LayoutDashboard size={18} />} label="Overview" isOpen={isExpanded} onNavigate={closeMobileSidebar} exact />

                <NavItem
                  icon={<Store size={18} />}
                  label="Retail Banking"
                  isOpen={isExpanded}
                  onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "Dashboard", href: "/dashboard/retail", exact: true },
                    { label: "Customers", href: "/dashboard/retail/customers" },
                    { label: "KYC", href: "/dashboard/retail/kyc" },
                    { label: "Mutual Funds", href: "/dashboard/retail/mutual-funds" },
                    { label: "Transactions", href: "/dashboard/retail/transactions" },
                    { label: "Wallets", href: "/dashboard/retail/wallets" },
                    { label: "Virtual Accounts", href: "/dashboard/retail/virtual-accounts" },
                    { label: "Bill Payments", href: "/dashboard/bill-payments" },
                    { label: "Customer Support", href: "/dashboard/support" },
                    { label: "Education", href: "/dashboard/retail/education" },
                    { label: "Portfolio Settings", href: "/dashboard/retail/portfolio" },
                    { label: "Stock Catalog", href: "/dashboard/retail/stock-catalog" },
                    { label: "Settings", href: "/dashboard/retail/settings" },
                    /*
                     * MVP: keep unavailable route entries in source, but exclude them from navigation.
                     * Add back after the matching backend APIs and frontend workflows are ready.
                     * { label: "Compliance", href: "/dashboard/retail/compliance" },
                     * { label: "Investments", href: "/dashboard/retail/investments" },
                     * { label: "Bonds", href: "/dashboard/retail/bonds" },
                     * { label: "Referrals", href: "/dashboard/retail/referrals" },
                     * { label: "Devices & Security", href: "/dashboard/retail/devices" },
                     * { label: "Products", href: "/dashboard/retail/products" },
                     * { label: "Analytics", href: "/dashboard/retail/analytics" },
                     */
                    ]}
                  />

                  {/* MVP: Corporate Banking is not in the currently enabled General/Retail scope.
                  <NavItem
                      icon={<Building2 size={18} />}
                    label="Corporate Banking"
                    isOpen={isExpanded}
                    onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "Dashboard", href: "/dashboard/corporate", exact: true },
                    { label: "Customers", href: "/dashboard/corporate/customers" },
                    { label: "Virtual Accounts", href: "/dashboard/corporate/virtual-accounts" },
                    { label: "Compliance & Verification", href: "/dashboard/corporate/compliance" },
                    { label: "Transactions", href: "/dashboard/corporate/transactions" },
                  ]}
                />
                */}

                <NavItem
                  icon={<GraduationCap size={18} />}
                  label="Customer Education"
                  isOpen={isExpanded}
                  onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "Overview", href: "/dashboard/learn", exact: true },
                    { label: "Investment Previews", href: "/dashboard/retail/education" },
                    { label: "Articles", href: "/dashboard/learn/articles" },
                    { label: "Topics", href: "/dashboard/learn/topics" },
                    { label: "Glossary", href: "/dashboard/learn/glossary" },
                    { label: "Quiz", href: "/dashboard/learn/quiz" },
                    { label: "Webinars", href: "/dashboard/learn/webinars" },
                  ]}
                />

                {isExpanded ? <hr className="border-gray-800 my-2 mx-2" /> : <div className="h-px bg-gray-800 my-2 mx-2"></div>}

                {/* MVP: pending-approval queue has no implemented route yet.
                <NavItem href="/dashboard/pending" icon={<ClipboardList size={18} />} label="Pending On Me" isOpen={isExpanded} onNavigate={closeMobileSidebar} hasDot />
                */}

                {/* MVP: retain routes in source until these sections have live APIs.
                <NavItem
                  icon={<FileText size={18} />}
                  label="Reports"
                  isOpen={isExpanded}
                  onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "Customer Reports", href: "/dashboard/reports/customers" },
                    { label: "Financial Reports", href: "/dashboard/reports/financial" },
                    { label: "Transaction Reports", href: "/dashboard/reports/transactions" },
                    { label: "Investment Reports", href: "/dashboard/reports/investments" },
                    { label: "Compliance Reports", href: "/dashboard/reports/compliance" },
                    { label: "Audit Reports", href: "/dashboard/reports/audit" },
                    { label: "Revenue Reports", href: "/dashboard/reports/revenue" },
                  ]}
                />

                <NavItem
                  icon={<Activity size={18} />}
                  label="System Monitoring"
                  isOpen={isExpanded}
                  onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "API Health", href: "/dashboard/monitoring/api" },
                    { label: "Integration Status", href: "/dashboard/monitoring/integrations" },
                    { label: "Failed Jobs", href: "/dashboard/monitoring/failed-jobs" },
                    { label: "Queue Monitor", href: "/dashboard/monitoring/queues" },
                    { label: "Background Jobs", href: "/dashboard/monitoring/jobs" },
                    { label: "Sync Logs", href: "/dashboard/monitoring/sync" },
                  ]}
                />

                <NavItem
                  icon={<Plug size={18} />}
                  label="Integrations"
                  isOpen={isExpanded}
                  onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "Paystack", href: "/dashboard/integrations/paystack" },
                    { label: "Flutterwave", href: "/dashboard/integrations/flutterwave" },
                    { label: "Interswitch", href: "/dashboard/integrations/interswitch" },
                    { label: "NIBSS", href: "/dashboard/integrations/nibss" },
                    { label: "Smile Identity", href: "/dashboard/integrations/smile" },
                    { label: "VerifyMe", href: "/dashboard/integrations/verifyme" },
                    { label: "Bloomberg", href: "/dashboard/integrations/bloomberg" },
                    { label: "Firebase", href: "/dashboard/integrations/firebase" },
                    { label: "Email", href: "/dashboard/integrations/email" },
                    { label: "SMS", href: "/dashboard/integrations/sms" },
                  ]}
                />

                <NavItem
                  icon={<Megaphone size={18} />}
                  label="Notifications"
                  isOpen={isExpanded}
                  onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "Push notifications", href: "/dashboard/notifications/push" },
                    { label: "Email templates", href: "/dashboard/notifications/email" },
                    { label: "SMS templates", href: "/dashboard/notifications/sms" },
                    { label: "Broadcast messages", href: "/dashboard/notifications/broadcast" },
                  ]}
                />

                <NavItem
                  icon={<Files size={18} />}
                  label="Content Management"
                  isOpen={isExpanded}
                  onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "Terms", href: "/dashboard/cms/terms" },
                    { label: "Privacy", href: "/dashboard/cms/privacy" },
                    { label: "Articles", href: "/dashboard/cms/articles" },
                    { label: "Research", href: "/dashboard/cms/research" },
                    { label: "Announcements", href: "/dashboard/cms/announcements" },
                  ]}
                />
                */}

                {isExpanded ? <hr className="border-gray-800 my-2 mx-2" /> : <div className="h-px bg-gray-800 my-2 mx-2"></div>}

                <NavItem
                  icon={<Users size={18} />}
                  label="Admin Management"
                  isOpen={isExpanded}
                  onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "Admin Users", href: "/dashboard/admins" },
                    { label: "Roles & Permissions", href: "/dashboard/permissions" },
                  ]}
                />
                <NavItem href="/dashboard/support" icon={<Headphones size={18} />} label="Customer Support" isOpen={isExpanded} onNavigate={closeMobileSidebar} />
                <NavItem href="/dashboard/activity-logs" icon={<History size={18} />} label="Activity Logs" isOpen={isExpanded} onNavigate={closeMobileSidebar} />

                {/* MVP: settings sub-routes are not implemented yet.
                <NavItem
                  icon={<Settings size={18} />}
                  label="Settings"
                  isOpen={isExpanded}
                  onNavigate={closeMobileSidebar}
                  subItems={[
                    { label: "Personal Settings", href: "/dashboard/settings/personal" },
                    { label: "Platform Settings", href: "/dashboard/settings/platform" },
                    { label: "Security", href: "/dashboard/settings/security" },
                    { label: "Roles & Permissions", href: "/dashboard/settings/roles" },
                    { label: "Feature Flags", href: "/dashboard/settings/features" },
                  ]}
                />
                */}
              </nav>
            </div>
          )}

        </div>

        <div className="shrink-0 border-t border-gray-900/60 px-4 py-4">
          <nav className="flex flex-col gap-1">
            <NavItem
              icon={<LogOut size={18} />}
              label="Log Out"
              isOpen={isExpanded}
              onNavigate={closeMobileSidebar}
              onClick={() => setIsLogoutModalOpen(true)}
            />
          </nav>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 w-full overflow-hidden">

        {/* Header */}
        <header className="h-16 bg-white dark:bg-gray-900 flex items-center justify-between px-4 sm:px-6 shrink-0 relative z-10 transition-colors duration-300 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="p-2 -ml-1 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
              onClick={toggleSidebar}
              aria-label="Toggle navigation menu"
            >
              <Menu size={22} />
            </button>

            {/* Logo visible on smaller screens to the right of the three bars */}
            <Link href="/dashboard" className="flex items-center lg:hidden">
              <div className="bg-black px-2.5 py-1 rounded-md flex items-center border border-gray-800/40 shadow-xs">
                <img
                  src="/assets/images/logo.png"
                  alt="Alpha10 Logo"
                  className="h-6 w-auto object-contain"
                />
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3 sm:gap-6">
            {/* Live Clock */}
            {currentTime && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 shadow-xs">
                <Clock size={14} className="text-[#961A1C]" />
                <span>{currentTime}</span>
              </div>
            )}

            <div className="flex items-center gap-3 cursor-pointer">
              <div className="hidden text-right md:block">
                <p className="text-sm font-semibold text-gray-800 dark:text-white">{adminName}</p>
                <p className="text-xs text-gray-500 font-medium">{roleLabel}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-[#961A1C] flex items-center justify-center text-white font-semibold text-sm border-2 border-white dark:border-gray-800">
                {initials}
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-auto relative scroll-smooth group">
          <div className="max-w-[1600px] mx-auto p-4 md:p-8">
            {children}
          </div>
        </div>

      </main>

      {/* Mobile Sidebar Overlay Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-300"
          onClick={closeMobileSidebar}
          aria-hidden="true"
        />
      )}

      {/* Logout Modal */}
      {isLogoutModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-sm w-full p-6 shadow-xl border border-gray-100 dark:border-gray-700">
            <div className="flex justify-center mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-500">
                <LogOut size={24} />
              </div>
            </div>
            <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white mb-2">Log Out</h3>
            <p className="text-center text-gray-500 dark:text-gray-400 mb-6 text-sm">
              Are you sure you want to log out of your account?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setIsLogoutModalOpen(false)}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setIsLogoutModalOpen(false);
                  try {
                    await logoutApi().unwrap();
                  } catch {
                    // Ignore logout network errors
                  }
                  dispatch(clearAuth());
                  router.push('/auth/login');
                }}
                className="flex-1 py-2.5 px-4 bg-[#961A1C] hover:bg-[#7a1517] text-white font-semibold rounded-lg transition-colors"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function NavItem({
  icon,
  label,
  href,
  isOpen,
  subItems,
  hasDot,
  onClick,
  exact,
  onNavigate,
}: {
  icon: React.ReactNode;
  label: string;
  href?: string;
  isOpen: boolean;
  subItems?: { label: string; href: string; exact?: boolean }[];
  hasDot?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  /** When true, only highlights if pathname matches href exactly (not prefix). */
  exact?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  const hasSubItems = subItems && subItems.length > 0;

  // exact=true  → only match pathname === href (e.g. Overview /dashboard)
  // exact=false → also match any sub-path (default behaviour)
  const isDirectActive = href
    ? exact
      ? pathname === href
      : pathname === href || pathname.startsWith(href + '/')
    : false;
  const isSubActive = subItems?.some((item) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + '/')
  );
  const isActive = isDirectActive || isSubActive;

  const [expandedOverride, setExpandedOverride] = useState<{ pathname: string; expanded: boolean } | null>(null);
  const isExpanded = expandedOverride?.pathname === pathname
    ? expandedOverride.expanded
    : Boolean(isSubActive);

  const handleClick = (e: React.MouseEvent) => {
    if (hasSubItems) {
      e.preventDefault();
      setExpandedOverride({ pathname, expanded: !isExpanded });
    }
  };

  const itemContent = (
    <>
      <div className={`${(isExpanded || isActive) && !hasSubItems ? 'text-white' : 'text-gray-400 group-hover:text-white'} transition-colors`}>
        {icon}
      </div>
      {isOpen && (
        <span className="whitespace-nowrap flex-1 text-sm">{label}</span>
      )}
      {isOpen && hasDot && (
        <span className="w-1.5 h-1.5 rounded-full bg-[#961A1C] ml-auto"></span>
      )}
      {isOpen && hasSubItems && (
        <div className="text-gray-400">
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      )}
    </>
  );

  return (
    <div className="flex flex-col">
      {onClick ? (
        <button
          onClick={(e) => {
            onClick(e);
            onNavigate?.();
          }}
          className={`flex items-center gap-3 px-4 py-2.5 rounded-sm transition-all duration-200 group w-full text-left text-gray-400 hover:bg-[#1a1a2e] hover:text-white font-medium`}
          title={isOpen ? "" : label}
        >
          {itemContent}
        </button>
      ) : href && !hasSubItems ? (
        <Link
          href={href}
          onClick={onNavigate}
          className={`flex items-center gap-3 px-4 py-2.5 rounded-sm transition-all duration-200 group ${isActive
            ? 'bg-gradient-to-r from-[#4d0000] to-[#961A1C] text-white font-medium shadow-sm'
            : 'text-gray-400 hover:bg-[#1a1a2e] hover:text-white font-medium'
            }`}
          title={isOpen ? "" : label}
        >
          {itemContent}
        </Link>
      ) : (
        <button
          onClick={handleClick}
          className={`flex items-center gap-3 px-4 py-2.5 rounded-sm transition-all duration-200 group w-full text-left ${isExpanded || isActive
            ? 'bg-gradient-to-r from-[#4d0000] to-[#961A1C] text-white font-medium shadow-sm'
            : 'text-gray-400 hover:bg-[#1a1a2e] hover:text-white font-medium'
            }`}
          title={isOpen ? "" : label}
        >
          {itemContent}
        </button>
      )}

      {/* Sub Items */}
      {hasSubItems && isExpanded && isOpen && (
        <div className="flex flex-col mt-2 ml-6 pl-4 border-l border-gray-700">
          {subItems.map((sub, idx) => {
            const isSubItemActive = sub.exact
              ? pathname === sub.href
              : pathname === sub.href || pathname.startsWith(sub.href + '/');
            return (
              <Link
                key={idx}
                href={sub.href}
                onClick={onNavigate}
                className={`py-2 text-sm transition-colors relative flex items-center ${isSubItemActive ? 'text-white font-semibold' : 'text-gray-400 hover:text-white'
                  }`}
              >
                {/* Connector line for the active or hovered item */}
                {isSubItemActive && (
                  <span className="absolute -left-[17px] w-3 h-[1px] bg-white"></span>
                )}
                {sub.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
