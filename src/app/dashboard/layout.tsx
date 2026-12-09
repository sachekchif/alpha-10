'use client';

import React, { useState, useEffect, useSyncExternalStore } from 'react';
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
  GraduationCap,
  Headphones,
} from 'lucide-react';

import { useAppDispatch, useAppSelector } from '@/auth/hooks/useReduxHooks';
import { clearAuth } from '@/auth/store/authSlice';
import { useLogoutMutation } from '@/auth/services/authApi';
import { hasFullAccess, getRoleLabel } from '@/auth/types/auth.types';
import { ProfileMenu } from './ProfileMenu';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { breadcrumbFor, visibleGroups, type NavEntry } from './navConfig';

const NAV_ICONS: Record<NavEntry['iconKey'], React.ReactNode> = {
  overview: <LayoutDashboard size={18} />,
  retail: <Store size={18} />,
  education: <GraduationCap size={18} />,
  admins: <Users size={18} />,
  support: <Headphones size={18} />,
  activity: <History size={18} />,
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  // The signed-in admin comes from client-only storage, so render it only after mount
  // to keep the server and client markup identical.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const router = useRouter();
  const pathname = usePathname();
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
    if (typeof window !== 'undefined' && !isAuthenticated && !token) {
      router.push('/auth/login?expired=true');
    }
  }, [isAuthenticated, token, router]);

  const userRole = user?.role;
  const fullAccess = hasFullAccess(userRole);
  const roleLabel = getRoleLabel(userRole);

  // Admin name: use real name from Redux, fallback gracefully
  const adminName = user?.name || user?.email?.split('@')[0] || 'Admin';

  const closeMobileSidebar = () => setMobileOpen(false);

  const groups = visibleGroups({ fullAccess, roleKnown: Boolean(userRole) });

  // Local sign-out must always happen, even if the server call fails or hangs.
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await Promise.race([
        logoutApi().unwrap(),
        new Promise((resolve) => setTimeout(resolve, 5000)),
      ]);
    } catch {
      // Ignore logout network errors
    } finally {
      dispatch(clearAuth());
      setLoggingOut(false);
      setIsLogoutModalOpen(false);
      router.push('/auth/login');
    }
  };

  return (
    <div className="flex h-screen bg-white dark:bg-gray-900 overflow-hidden font-sans text-gray-800 dark:text-gray-200 transition-colors duration-300">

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

        {groups.length > 0 ? (
          <div className="flex-1 min-h-0 overflow-y-auto py-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {groups.map((group, groupIndex) => (
              <React.Fragment key={group.id}>
                {groupIndex > 0 && (
                  <div className="mx-6 my-4 h-px bg-gray-800" role="separator" aria-hidden="true" />
                )}
                <div className="px-4">
                  {isExpanded && groupIndex === 0 && group.title && (
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-3 px-2">{group.title}</p>
                  )}
                  <nav className="flex flex-col gap-1" aria-label={group.title ?? group.id}>
                    {group.entries.map((entry) => (
                      <NavItem
                        key={entry.label}
                        href={entry.href}
                        exact={entry.exact}
                        icon={NAV_ICONS[entry.iconKey]}
                        label={entry.label}
                        isOpen={isExpanded}
                        onNavigate={closeMobileSidebar}
                        subItems={entry.items}
                      />
                    ))}
                  </nav>
                </div>
              </React.Fragment>
            ))}
          </div>
        ) : (
          /* Spacer keeps the footer pinned to the bottom when no menu group is visible */
          <div className="flex-1" />
        )}

        {/* The footer's top line only draws when there is a menu above it */}
        <div className={`shrink-0 px-4 py-4 ${groups.length > 0 ? 'border-t border-gray-900/60' : ''}`}>
          <nav className="flex flex-col gap-1" aria-label="Account">
            <NavItem
              icon={<LogOut size={18} />}
              label="Log out"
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
        <header className="h-16 bg-white dark:bg-gray-900 flex items-center justify-between px-4 sm:px-8 shrink-0 relative z-20 border-b border-gray-200/70 border-t-2 border-t-[#961A1C] dark:border-gray-800">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="p-2 -ml-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
              onClick={toggleSidebar}
              aria-label="Toggle navigation menu"
            >
              <Menu size={20} />
            </button>

            {/* Logo visible on smaller screens to the right of the three bars */}
            <Link href="/dashboard" className="flex items-center lg:hidden">
              <div className="bg-black px-2.5 py-1 rounded-md flex items-center">
                <img src="/assets/images/logo.png" alt="Alpha10 Logo" className="h-5 w-auto object-contain" />
              </div>
            </Link>

            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
              {breadcrumbFor(pathname).map((crumb, i, all) => (
                <React.Fragment key={crumb}>
                  {i > 0 && <span aria-hidden="true" className="text-gray-300">/</span>}
                  <span className={i === all.length - 1 ? 'truncate font-medium text-gray-900 dark:text-white' : 'truncate text-gray-500'}>
                    {crumb}
                  </span>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <ProfileMenu
            name={adminName}
            email={user?.email}
            role={roleLabel}
            ready={mounted}
            onLogout={() => setIsLogoutModalOpen(true)}
          />
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-auto relative scroll-smooth group">
          <div className="max-w-[1440px] mx-auto px-4 py-6 sm:px-8 md:py-8">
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
      <ConfirmDialog
        open={isLogoutModalOpen}
        title="Log out"
        message="You will need to sign in again to continue."
        confirmText="Log out"
        danger
        loading={loggingOut}
        onConfirm={handleLogout}
        onCancel={() => setIsLogoutModalOpen(false)}
      />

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
