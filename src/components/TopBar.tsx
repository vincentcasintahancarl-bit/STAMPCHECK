import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, LogOut, Palette, ShieldAlert, User, UserCog } from 'lucide-react';
import { NavTab, SettingsSection } from '../types/school';
import { OwnerBadge } from './OwnerBadge';

interface TopBarProps {
  activeTab: NavTab;
  unreadMailCount: number;
  upcomingEventsCount?: number;
  pendingFriendRequestsCount?: number;
  pendingReportsCount?: number;
  isTeacherMonitor?: boolean;
  isAppOwner?: boolean;
  isSettingsOpen: boolean;
  activeSettingsSection: SettingsSection;
  activeMemberName: string;
  isSignedIn: boolean;
  isProfileTabHidden?: boolean;
  onToggleProfileTab?: () => void;
  onSelectTab: (tab: NavTab) => void;
  onOpenSettingsSection: (section: SettingsSection) => void;
  onLogOut: () => void;
}

const BASE_NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: NavTab.FEED, label: 'Feed' },
  { id: NavTab.LESSONS, label: 'Classes' },
  { id: NavTab.FRIENDS, label: 'People' },
  { id: NavTab.MAIL, label: 'Mail' },
];

export function TopBar({
  activeTab,
  unreadMailCount,
  upcomingEventsCount = 0,
  pendingFriendRequestsCount = 0,
  pendingReportsCount = 0,
  isTeacherMonitor = false,
  isAppOwner = false,
  isSettingsOpen,
  activeSettingsSection,
  activeMemberName,
  isSignedIn,
  isProfileTabHidden = false,
  onToggleProfileTab,
  onSelectTab,
  onOpenSettingsSection,
  onLogOut,
}: TopBarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-40 shrink-0 bg-[#FFFDF8]/95 dark:bg-[#12100E]/95 backdrop-blur-md border-b border-[#E2D9C6] dark:border-[#3D362D]">
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 h-12 sm:h-15 md:h-16 flex items-center justify-between gap-2 sm:gap-6 lg:gap-8">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              setIsMenuOpen(false);
              onSelectTab(NavTab.FEED);
            }}
            className="font-display text-[17px] sm:text-[24px] font-bold tracking-[0.01em] text-[#1C1917] dark:text-[#F7F3EA] whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)] rounded py-0.5"
          >
            Stamp Check
          </button>
          {isAppOwner && <OwnerBadge size="xs" />}
        </div>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center md:gap-4 lg:gap-6"
        >
          {BASE_NAV_ITEMS.map((item) => {
            const isActive = !isSettingsOpen && activeTab === item.id;
            const showMailCount = item.id === NavTab.MAIL && unreadMailCount > 0;
            const showEventsCount =
              item.id === NavTab.LESSONS && upcomingEventsCount > 0;
            const showFriendRequestsCount =
              item.id === NavTab.FRIENDS && pendingFriendRequestsCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onSelectTab(item.id);
                }}
                className={`relative py-2 inline-flex items-center gap-1.5 text-sm font-medium tracking-[0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)] rounded ${
                  isActive
                    ? 'text-[var(--theme-accent-text)]'
                    : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
                }`}
              >
                <span>
                  {item.label}
                  {showMailCount && (
                    <span className="ml-1 font-mono text-xs tabular-nums text-[var(--theme-accent-text)]">
                      ({unreadMailCount})
                    </span>
                  )}
                  {showEventsCount && (
                    <span className="ml-1 font-mono text-xs tabular-nums text-[var(--theme-accent-text)]">
                      ({upcomingEventsCount})
                    </span>
                  )}
                  {showFriendRequestsCount && (
                    <span className="ml-1 font-mono text-xs tabular-nums text-[var(--theme-accent-text)]">
                      ({pendingFriendRequestsCount})
                    </span>
                  )}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[var(--theme-accent-text)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 flex items-center gap-1.5 sm:gap-2">
          {isSignedIn && isProfileTabHidden && onToggleProfileTab && (
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                onToggleProfileTab();
              }}
              title="Show floating profile tab"
              aria-label="Show floating profile tab"
              className="inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:px-2.5 sm:py-2 text-xs font-medium text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)] border border-[var(--theme-accent-border)] hover:bg-[var(--theme-accent-soft-hover)] rounded-lg sm:rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)]"
            >
              <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Show Profile</span>
            </button>
          )}

          <div ref={menuContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label="Open settings menu"
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              title="Settings"
              className={`inline-flex items-center justify-center gap-1 w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-md border transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#12100E] ${
                isSettingsOpen ||
                isMenuOpen ||
                (!isSettingsOpen && activeTab === NavTab.MONITOR)
                  ? 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent-border)] text-[var(--theme-accent-text)]'
                  : 'bg-[#FFFDF8] dark:bg-[#1C1916] border-[#D8CEBA] dark:border-[#4A4137] text-[#443D34] dark:text-[#E5DEC9] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C] hover:border-[#C5B99F] dark:hover:border-[#635648]'
              }`}
            >
              <span className="w-1 h-1 rounded-full bg-current" aria-hidden="true" />
              <span className="w-1 h-1 rounded-full bg-current" aria-hidden="true" />
              <span className="w-1 h-1 rounded-full bg-current" aria-hidden="true" />
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                aria-label="Settings options"
                className="absolute right-0 mt-2 w-64 rounded-lg border border-[#E2D9C6] dark:border-[#3D362D] bg-[#FFFDF8] dark:bg-[#161412] shadow-lg overflow-hidden z-50 divide-y divide-[#ECE5D5] dark:divide-[#342E26]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenSettingsSection(SettingsSection.APPEARANCE);
                  }}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                    isSettingsOpen &&
                    activeSettingsSection === SettingsSection.APPEARANCE
                      ? 'bg-[var(--theme-accent-soft)]'
                      : 'hover:bg-[#F5F0E6] dark:hover:bg-[#221E1A]'
                  }`}
                >
                  <Palette
                    className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                      Theme &amp; Doodle Art
                    </span>
                    <span className="block text-[11px] text-[#6B6155] dark:text-[#B8AFA0] mt-0.5">
                      Colors, dark mode &amp; background doodles
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenSettingsSection(SettingsSection.ACCOUNT);
                  }}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                    isSettingsOpen &&
                    activeSettingsSection === SettingsSection.ACCOUNT
                      ? 'bg-[var(--theme-accent-soft)]'
                      : 'hover:bg-[#F5F0E6] dark:hover:bg-[#221E1A]'
                  }`}
                >
                  <UserCog
                    className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                      <span>Edit Profile</span>
                      {isAppOwner && <OwnerBadge size="xs" />}
                    </span>
                    <span className="block text-[11px] text-[#6B6155] dark:text-[#B8AFA0] mt-0.5 truncate">
                      Portrait &amp; profile for {activeMemberName}
                    </span>
                  </span>
                </button>

                {isTeacherMonitor && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onSelectTab(NavTab.MONITOR);
                    }}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                      !isSettingsOpen && activeTab === NavTab.MONITOR
                        ? 'bg-[var(--theme-accent-soft)]'
                        : 'hover:bg-[#F5F0E6] dark:hover:bg-[#221E1A]'
                    }`}
                  >
                    <ShieldAlert
                      className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                        <span>Teacher Monitor</span>
                        {pendingReportsCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-[#FAF3F1] dark:bg-[#2D1414] border border-[#E5C9C5] dark:border-[#7F3232] font-mono text-[10px] font-semibold tabular-nums text-[#7C1D1D] dark:text-[#FCA5A5]">
                            {pendingReportsCount}
                          </span>
                        )}
                      </span>
                      <span className="block text-[11px] text-[#6B6155] dark:text-[#B8AFA0] mt-0.5">
                        Review reports, warnings &amp; accounts
                      </span>
                    </span>
                  </button>
                )}

                {isSignedIn && onToggleProfileTab && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onToggleProfileTab();
                    }}
                    className="w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-[#F5F0E6] dark:hover:bg-[#221E1A]"
                  >
                    {isProfileTabHidden ? (
                      <Eye
                        className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <EyeOff
                        className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                        {isProfileTabHidden
                          ? 'Show Profile Tab'
                          : 'Hide Profile Tab'}
                      </span>
                      <span className="block text-[11px] text-[#6B6155] dark:text-[#B8AFA0] mt-0.5">
                        {isProfileTabHidden
                          ? 'Restore the floating draggable profile tab'
                          : 'Hide the floating profile tab from screen'}
                      </span>
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onLogOut();
                  }}
                  className="w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-[#FAF3F1] dark:hover:bg-[#2D1414]"
                >
                  <LogOut
                    className="w-4 h-4 text-[#7C1D1D] dark:text-[#FCA5A5] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-[#7C1D1D] dark:text-[#FCA5A5]">
                      Log Out
                    </span>
                    <span className="block text-[11px] text-[#6B6155] dark:text-[#B8AFA0] mt-0.5">
                      {isSignedIn
                        ? 'Sign out of your school account'
                        : 'Return to sign-in screen'}
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
