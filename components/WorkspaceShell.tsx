'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Download,
  FileCode2,
  FolderKanban,
  HardDrive,
  History,
  LayoutDashboard,
  LayoutTemplate,
  MapPin,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { performGlobalSearch, type SearchResultType } from '@/lib/logic';
import { useOnlineStatus, usePWAInstall } from '@/hooks/usePWA';
import { useWorkspace } from './WorkspaceProvider';

const NAV_ITEMS = [
  { href: '/workspace', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/workspace/projects', label: 'Projects', icon: FolderKanban },
  { href: '/workspace/timeline', label: 'Timeline', icon: Clock },
  { href: '/workspace/prompts', label: 'Prompt Library', icon: FileCode2 },
  { href: '/workspace/characters', label: 'Characters', icon: Users },
  { href: '/workspace/styles-locations', label: 'Styles & Locations', icon: MapPin },
  { href: '/workspace/assets', label: 'Asset Vault', icon: HardDrive },
  { href: '/workspace/history', label: 'Generation History', icon: History },
  { href: '/workspace/costs', label: 'Cost Tracker', icon: DollarSign },
  { href: '/workspace/templates', label: 'Templates', icon: LayoutTemplate },
  { href: '/workspace/settings', label: 'Settings', icon: Settings },
];

const SEARCH_FILTERS: Array<{ value: SearchResultType | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'project', label: 'Projects' },
  { value: 'shot', label: 'Shots' },
  { value: 'prompt', label: 'Prompts' },
  { value: 'character', label: 'Characters' },
  { value: 'location', label: 'Locations' },
  { value: 'style', label: 'Styles' },
  { value: 'asset', label: 'Assets' },
  { value: 'take', label: 'Takes' },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    settings,
    projects,
    shots,
    prompts,
    characters,
    locations,
    styles,
    assetsMeta,
    takes,
    updateSettings,
    setTheme,
    markAllNotificationsRead,
    clearNotifications,
    downloadWorkspaceBackup,
  } = useWorkspace();

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<SearchResultType | 'all'>('all');
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const collapsed = settings.sidebarCollapsed;
  const unreadCount = settings.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(
    () =>
      performGlobalSearch({
        query: searchQuery,
        filter: searchFilter,
        projects,
        shots,
        prompts,
        characters,
        locations,
        styles,
        assets: assetsMeta,
        takes,
      }),
    [
      assetsMeta,
      characters,
      locations,
      projects,
      prompts,
      searchFilter,
      searchQuery,
      shots,
      styles,
      takes,
    ]
  );

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-[#101114] dark:bg-[#101114] dark:text-[#F3F4F6]">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={`hidden lg:flex flex-col shrink-0 border-r border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] transition-[width] duration-200 ${
          collapsed ? 'w-[74px]' : 'w-[252px]'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-black/10 dark:border-white/[0.08] px-4">
          {!collapsed && (
            <Link
              href="/workspace"
              className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-[#101114] dark:text-white whitespace-nowrap"
            >
              TAKELOG
            </Link>
          )}
          <button
            type="button"
            onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#101114] dark:hover:text-white transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/[0.06] hover:text-[#101114] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="border-t border-black/10 dark:border-white/[0.08] p-3">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#101114] dark:hover:text-white transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>Public Site &amp; Guides</span>
            </Link>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white dark:bg-[#191B21] border-r border-black/10 dark:border-white/10">
            <div className="flex h-16 items-center justify-between border-b border-black/10 dark:border-white/[0.08] px-4">
              <span className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight">
                TAKELOG
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close sidebar"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-violet-600 text-white'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-black/10 dark:border-white/[0.08] p-3">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-neutral-500 hover:text-[#101114] dark:hover:text-white"
              >
                <BookOpen className="h-4 w-4" />
                <span>Public Site &amp; Guides</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Workspace Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-black/10 dark:border-white/[0.08] bg-[#F7F8FA]/90 dark:bg-[#101114]/90 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex flex-1 items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation drawer"
              className="lg:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21]"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open global search"
              className="flex h-10 min-w-0 flex-1 max-w-md sm:flex-initial sm:w-80 items-center justify-between gap-2 sm:gap-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] px-3 sm:px-3.5 text-sm text-neutral-500 dark:text-neutral-400 hover:border-violet-500/50 transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-4 w-4 shrink-0" />
                <span className="truncate">Search projects, shots, prompts...</span>
              </span>
              <kbd className="hidden sm:inline-block rounded border border-black/10 dark:border-white/10 px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] text-neutral-400">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install App</span>
              </button>
            )}
            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setIosGuideOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/10 px-3 py-2 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install App</span>
              </button>
            )}

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={() => setTheme(settings.theme === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} mode`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] text-neutral-600 dark:text-neutral-300 hover:text-[#101114] dark:hover:text-white transition-colors"
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Notifications Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setUserMenuOpen(false);
                }}
                aria-label="Open notifications"
                aria-expanded={notifOpen}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] text-neutral-600 dark:text-neutral-300 hover:text-[#101114] dark:hover:text-white transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="sr-only">{unreadCount} unread notifications</span>
                )}
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-4 shadow-2xl z-50">
                  <div className="flex items-center justify-between border-b border-black/10 dark:border-white/[0.08] pb-3">
                    <h3 className="text-sm font-semibold">Workspace Events</h3>
                    <div className="flex items-center gap-3 text-xs">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-violet-500 hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                      {settings.notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={clearNotifications}
                          className="text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-200"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 max-h-72 overflow-y-auto space-y-2">
                    {settings.notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-neutral-500">
                        No workspace events recorded yet. Actions like creating projects, approving takes, or exporting backups appear here.
                      </p>
                    ) : (
                      settings.notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-3 text-xs ${
                            n.read
                              ? 'border-black/5 dark:border-white/5 opacity-75'
                              : 'border-violet-500/30 bg-violet-500/5'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#101114] dark:text-white">
                              {n.title}
                            </span>
                            <span className="font-[family-name:var(--font-mono)] text-[10px] text-neutral-500">
                              {new Date(n.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="mt-1 text-neutral-600 dark:text-neutral-300">
                            {n.message}
                          </p>
                          {n.href && (
                            <Link
                              href={n.href}
                              onClick={() => setNotifOpen(false)}
                              className="mt-1.5 inline-block font-medium text-blue-500 hover:underline"
                            >
                              View record
                            </Link>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User / Workspace Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Workspace menu"
                aria-expanded={userMenuOpen}
                className="flex h-10 items-center gap-2 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] px-3 text-xs font-semibold hover:border-violet-500/50 transition-colors"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-600/20 text-violet-600 dark:text-violet-400 font-bold">
                  {(settings.creatorName || 'C').slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {settings.workspaceName}
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-2 shadow-2xl z-50 text-sm">
                  <div className="border-b border-black/10 dark:border-white/[0.08] px-3 py-2.5">
                    <p className="font-semibold truncate">{settings.workspaceName}</p>
                    <p className="text-xs text-neutral-500 truncate">
                      {settings.creatorName} · Local-First
                    </p>
                  </div>
                  <div className="py-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        downloadWorkspaceBackup();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export JSON Backup</span>
                    </button>
                    <Link
                      href="/workspace/settings"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>Workspace Settings</span>
                    </Link>
                    <Link
                      href="/"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Public Website</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Offline Mode Indicator */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/95 px-3.5 py-2 text-xs font-medium text-amber-100 shadow-lg"
        >
          <WifiOff className="h-3.5 w-3.5 text-amber-400" />
          <span>Offline Mode — Local IndexedDB workspace active</span>
        </div>
      )}

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global workspace search"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-4 pt-16 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-black/10 dark:border-white/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 text-neutral-400 shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, shots, prompts, characters, locations, styles, assets, takes..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-500"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close global search"
                className="rounded-lg px-2 py-1 text-xs text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
              >
                Esc
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-black/10 dark:border-white/[0.08] px-4 py-2">
              {SEARCH_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setSearchFilter(f.value)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    searchFilter === f.value
                      ? 'bg-violet-600 text-white'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="max-h-96 overflow-y-auto p-3">
              {!searchQuery.trim() ? (
                <div className="py-10 text-center text-sm text-neutral-500">
                  Type keywords such as a character name, camera prompt, seed, or asset filename.
                </div>
              ) : searchResults.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-medium">No matching records found</p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Try clearing the category filter or searching by provider, tag, or shot title.
                  </p>
                </div>
              ) : (
                <ul className="space-y-1">
                  {searchResults.map((hit) => (
                    <li key={`${hit.type}-${hit.id}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          router.push(hit.href);
                        }}
                        className="flex w-full items-start justify-between gap-4 rounded-xl px-3.5 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{hit.title}</p>
                          <p className="text-xs text-neutral-500 truncate">{hit.subtitle}</p>
                          {hit.matchedText && (
                            <p className="mt-1 text-xs text-neutral-400 line-clamp-1 font-[family-name:var(--font-mono)]">
                              {hit.matchedText}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 text-[11px] font-medium capitalize text-violet-500">
                          {hit.type}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* iOS PWA Install Guide */}
      {iosGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-xl">
            <h3 className="text-base font-bold">Install TAKELOG on iOS</h3>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
              Tap the Share icon in Safari, then choose Add to Home Screen for offline studio access.
            </p>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white"
            >
              <Check className="h-4 w-4" />
              <span>Got it</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
