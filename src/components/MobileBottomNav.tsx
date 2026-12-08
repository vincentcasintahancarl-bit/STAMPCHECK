import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Flame,
  Home,
  LogOut,
  Mail,
  MoveUpRight,
  Plus,
  Shield,
  Target,
  User,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import {
  LessonUnit,
  MemberStreak,
  MemberStudyGoal,
  NavTab,
  SchoolMember,
  UserRole,
} from '../types/school';
import {
  formatCourseShort,
  getMemberUsername,
  getTeacherMonitoredClub,
  isMemberOnline,
} from '../utils/storage';
import { ClubBadge } from './ClubBadge';
import { MemberAvatar } from './MemberAvatar';
import { MemberRoleBadge } from './MemberRoleBadge';

interface MobileBottomNavProps {
  activeTab: NavTab;
  unreadMailCount: number;
  pendingFriendRequestsCount?: number;
  isOverlayViewActive: boolean;
  onSelectTab: (tab: NavTab) => void;
  isProfileDragActive?: boolean;
  isProfileNearDock?: boolean;
  isProfileDocked?: boolean;
  activeMember?: SchoolMember;
  members?: SchoolMember[];
  isAppOwner?: boolean;
  userEmail?: string | null;
  lessons?: LessonUnit[];
  studyGoal?: MemberStudyGoal;
  memberStreak?: MemberStreak;
  currentTimeMs?: number;
  isViewingOwnProfile?: boolean;
  onUndockProfile?: () => void;
  onOpenAccountInfo?: (memberId: string) => void;
  onOpenEditAccount?: () => void;
  onSignOut?: () => void;
}

const BASE_MOBILE_NAV_ITEMS: {
  id: NavTab;
  label: string;
  Icon: typeof Home;
}[] = [
  { id: NavTab.FEED, label: 'Feed', Icon: Home },
  { id: NavTab.LESSONS, label: 'Classes', Icon: BookOpen },
  { id: NavTab.FRIENDS, label: 'People', Icon: Users },
  { id: NavTab.MAIL, label: 'Mail', Icon: Mail },
];

export function MobileBottomNav({
  activeTab,
  unreadMailCount,
  pendingFriendRequestsCount = 0,
  isOverlayViewActive,
  onSelectTab,
  isProfileDragActive = false,
  isProfileNearDock = false,
  isProfileDocked = false,
  activeMember,
  members = [],
  isAppOwner = false,
  userEmail,
  lessons = [],
  studyGoal,
  memberStreak,
  currentTimeMs,
  isViewingOwnProfile = false,
  onUndockProfile,
  onOpenAccountInfo,
  onOpenEditAccount,
  onSignOut,
}: MobileBottomNavProps) {
  const [isProfileSheetOpen, setIsProfileSheetOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const pullDragRef = useRef<{
    pointerId: number;
    startY: number;
    triggered: boolean;
  } | null>(null);
  const suppressProfileClickRef = useRef(false);

  useEffect(() => {
    if (!isProfileDocked) {
      setIsProfileSheetOpen(false);
    }
  }, [isProfileDocked]);

  useEffect(() => {
    if (!isProfileSheetOpen) return;

    const handlePointerDownOutside = (event: MouseEvent | TouchEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setIsProfileSheetOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileSheetOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDownOutside);
    document.addEventListener('touchstart', handlePointerDownOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
      document.removeEventListener('touchstart', handlePointerDownOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileSheetOpen]);

  const handleDockedPointerDown = (
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (event.button !== 0 || !onUndockProfile) return;
    suppressProfileClickRef.current = false;
    pullDragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      triggered: false,
    };
  };

  const handleDockedPointerMove = (
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    const drag = pullDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || drag.triggered) return;
    const dy = event.clientY - drag.startY;
    if (dy <= -26) {
      drag.triggered = true;
      suppressProfileClickRef.current = true;
      pullDragRef.current = null;
      setIsProfileSheetOpen(false);
      onUndockProfile?.();
    }
  };

  const handleDockedPointerEnd = (
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    const drag = pullDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    pullDragRef.current = null;
    if (suppressProfileClickRef.current) {
      window.setTimeout(() => {
        suppressProfileClickRef.current = false;
      }, 60);
    }
  };

  const isTeacher = activeMember?.role === UserRole.TEACHER;
  const monitoredClub =
    activeMember && isTeacher ? getTeacherMonitoredClub(activeMember) : undefined;
  const monitoredClubMembers =
    activeMember && monitoredClub
      ? members.filter(
          (m) =>
            m.id !== activeMember.id &&
            m.club?.trim().toLowerCase() === monitoredClub.toLowerCase()
        )
      : [];
  const validLessonIds = new Set(lessons.map((l) => l.id));
  const completedGoalsCount = studyGoal
    ? studyGoal.completedLessonIds.filter((id) => validLessonIds.has(id)).length
    : 0;
  const weeklyTarget = studyGoal ? Math.max(1, studyGoal.weeklyTarget) : 1;

  const isProfileButtonActive = isProfileSheetOpen || isViewingOwnProfile;

  return (
    <nav
      ref={navRef}
      aria-label="Mobile Bottom Navigation"
      className={`md:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-md border-t pb-safe transition-colors duration-150 ${
        isProfileNearDock
          ? 'bg-[#FAF5EB]/98 dark:bg-[#191613]/98 border-[var(--theme-accent)]'
          : 'bg-[#FFFDF8]/95 dark:bg-[#12100E]/95 border-[#E2D9C6] dark:border-[#3D362D]'
      }`}
    >
      {/* Docked Profile Quick Menu */}
      {isProfileDocked && isProfileSheetOpen && activeMember && (
        <section
          aria-label="Docked profile menu"
          className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 w-[280px] max-w-[calc(100vw-20px)] rounded-xl border border-[#D8CEBA] dark:border-[#4A4137] bg-[#FFFDF8]/98 dark:bg-[#161412]/98 backdrop-blur-md shadow-xl overflow-hidden z-50"
        >
          <div className="px-3 py-2 bg-[#F5F0E6] dark:bg-[#221E1A] border-b border-[#E2D9C6] dark:border-[#3D362D] flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#574F45] dark:text-[#CEC5B6] truncate">
              Profile · Docked in bar
            </span>

            <div className="flex items-center gap-1 shrink-0">
              {onUndockProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileSheetOpen(false);
                    onUndockProfile();
                  }}
                  title="Float profile tab"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)] border border-[var(--theme-accent-border)] hover:bg-[var(--theme-accent-soft-hover)] transition-colors whitespace-nowrap"
                >
                  <MoveUpRight className="w-3 h-3" aria-hidden="true" />
                  <span>Float</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsProfileSheetOpen(false)}
                aria-label="Close profile menu"
                className="p-1 rounded text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA] hover:bg-[#EAE2D1] dark:hover:bg-[#312B25] transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3.5 space-y-3">
            <div className="flex items-start gap-2.5">
              {onOpenAccountInfo ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileSheetOpen(false);
                    onOpenAccountInfo(activeMember.id);
                  }}
                  aria-label={`Open full profile for ${activeMember.name}`}
                  className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)]"
                >
                  <MemberAvatar
                    name={activeMember.name}
                    src={activeMember.avatarUrl}
                    size="md"
                    isOnline={isMemberOnline(activeMember, currentTimeMs)}
                  />
                </button>
              ) : (
                <MemberAvatar
                  name={activeMember.name}
                  src={activeMember.avatarUrl}
                  size="md"
                  isOnline={isMemberOnline(activeMember, currentTimeMs)}
                />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F7F3EA] truncate">
                    {activeMember.name}
                  </p>
                  <MemberRoleBadge
                    role={activeMember.role}
                    isOwner={activeMember.isOwner || isAppOwner}
                    isMonitor={activeMember.isMonitor}
                    size="xs"
                  />
                </div>
                <p className="text-xs font-mono text-[var(--theme-accent-text)] truncate">
                  @{getMemberUsername(activeMember.name, activeMember.username)}
                </p>
                <p className="text-[11px] text-[#574F45] dark:text-[#CEC5B6] truncate mt-0.5">
                  {activeMember.gradeOrDept}
                  {activeMember.courseOrTrack
                    ? ` · ${formatCourseShort(activeMember.courseOrTrack)}`
                    : ''}
                  {activeMember.section ? ` · ${activeMember.section}` : ''}
                </p>
                {userEmail && (
                  <p className="text-[11px] text-[#6B6155] dark:text-[#B8AFA0] truncate">
                    {userEmail}
                  </p>
                )}
              </div>
            </div>

            {activeMember.club && (
              <div>
                <ClubBadge club={activeMember.club} size="xs" />
              </div>
            )}

            <dl className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#ECE5D5] dark:border-[#342E26] text-center divide-x divide-[#ECE5D5] dark:divide-[#342E26]">
              {isTeacher ? (
                <>
                  <div className="px-1">
                    <dt className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0] flex items-center justify-center gap-1">
                      <BookOpen className="w-3 h-3 text-[var(--theme-accent-text)]" aria-hidden="true" />
                      <span>Course</span>
                    </dt>
                    <dd className="font-mono text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA] mt-0.5 truncate">
                      {formatCourseShort(activeMember.courseOrTrack) || 'Faculty'}
                    </dd>
                  </div>
                  <div className="px-1">
                    <dt className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0] flex items-center justify-center gap-1">
                      <Shield className="w-3 h-3 text-[#8C6D3B] dark:text-[#D4B475]" aria-hidden="true" />
                      <span>Club</span>
                    </dt>
                    <dd className="font-mono text-xs font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA] mt-0.5">
                      {monitoredClub ? monitoredClubMembers.length : 0}
                    </dd>
                  </div>
                  <div className="px-1">
                    <dt className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0]">
                      Status
                    </dt>
                    <dd className="text-[11px] font-semibold text-[#1F4E2E] dark:text-[#86EFAC] mt-0.5">
                      Active
                    </dd>
                  </div>
                </>
              ) : (
                <>
                  <div className="px-1">
                    <dt className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0] flex items-center justify-center gap-1">
                      <Flame className="w-3 h-3 text-[#8C6D3B] dark:text-[#D4B475]" aria-hidden="true" />
                      <span>Streak</span>
                    </dt>
                    <dd className="font-mono text-xs font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA] mt-0.5">
                      {memberStreak?.currentStreak ?? 0}d
                    </dd>
                  </div>
                  <div className="px-1">
                    <dt className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0] flex items-center justify-center gap-1">
                      <CalendarCheck className="w-3 h-3 text-[var(--theme-accent-text)]" aria-hidden="true" />
                      <span>Opened</span>
                    </dt>
                    <dd className="font-mono text-xs font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA] mt-0.5">
                      {memberStreak?.totalDaysOpened ?? 0}d
                    </dd>
                  </div>
                  <div className="px-1">
                    <dt className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0] flex items-center justify-center gap-1">
                      <Target className="w-3 h-3 text-[var(--theme-accent-text)]" aria-hidden="true" />
                      <span>Goals</span>
                    </dt>
                    <dd className="font-mono text-xs font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA] mt-0.5">
                      {completedGoalsCount}/{weeklyTarget}
                    </dd>
                  </div>
                </>
              )}
            </dl>

            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#ECE5D5] dark:border-[#342E26]">
              {onOpenAccountInfo && (
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileSheetOpen(false);
                    onOpenAccountInfo(activeMember.id);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md transition-colors whitespace-nowrap"
                >
                  <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>View Profile</span>
                </button>
              )}

              {onOpenEditAccount && (
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileSheetOpen(false);
                    onOpenEditAccount();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] hover:bg-[#ECE5D5] dark:hover:bg-[#2C2721] rounded-md transition-colors whitespace-nowrap"
                >
                  <UserCog className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            {onSignOut && (
              <button
                type="button"
                onClick={() => {
                  setIsProfileSheetOpen(false);
                  onSignOut();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#7C1D1D] dark:text-[#FCA5A5] bg-[#FAF3F1] dark:bg-[#2D1414] border border-[#E5C9C5] dark:border-[#7F3232] hover:opacity-90 rounded-md transition-opacity whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </section>
      )}

      <div className="flex items-stretch h-[52px] px-0.5">
        {BASE_MOBILE_NAV_ITEMS.slice(0, 2).map(({ id, label, Icon }) => {
          const isActive =
            !isOverlayViewActive && !isProfileSheetOpen && activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setIsProfileSheetOpen(false);
                onSelectTab(id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-1 transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--theme-accent-text)] ${
                isActive
                  ? 'text-[var(--theme-accent-text)]'
                  : 'text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-2.5 h-0.5 rounded-b bg-[var(--theme-accent-text)]"
                />
              )}
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className="w-[18px] h-[18px]"
                  strokeWidth={isActive ? 2.25 : 1.75}
                  aria-hidden="true"
                />
              </span>
              <span
                className={`text-[10px] leading-none tracking-tight whitespace-nowrap truncate max-w-full ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}

        {/* Added middle drop space while user drags FloatingProfileTab on mobile */}
        {!isProfileDocked && isProfileDragActive && (
          <div
            aria-label="Drop profile tab here to dock as a button"
            className={`flex-1 min-w-0 my-1 mx-0.5 rounded-lg border-dashed flex flex-col items-center justify-center gap-0.5 px-1 transition-all duration-150 ${
              isProfileNearDock
                ? 'border-2 border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] scale-[1.02]'
                : 'border border-[#CBBFA8] dark:border-[#635648] bg-[#F5F0E6]/75 dark:bg-[#221E1A]/75 text-[#6B6155] dark:text-[#B8AFA0]'
            }`}
          >
            {isProfileNearDock ? (
              <User className="w-[17px] h-[17px]" aria-hidden="true" />
            ) : (
              <Plus className="w-[17px] h-[17px]" aria-hidden="true" />
            )}
            <span className="text-[9px] leading-none font-semibold whitespace-nowrap">
              {isProfileNearDock ? 'Drop' : 'Profile'}
            </span>
          </div>
        )}

        {/* Docked Profile Button in the middle of option buttons */}
        {isProfileDocked && activeMember && (
          <button
            type="button"
            onPointerDown={handleDockedPointerDown}
            onPointerMove={handleDockedPointerMove}
            onPointerUp={handleDockedPointerEnd}
            onPointerCancel={handleDockedPointerEnd}
            onClick={() => {
              if (suppressProfileClickRef.current) {
                suppressProfileClickRef.current = false;
                return;
              }
              setIsProfileSheetOpen((prev) => !prev);
            }}
            aria-expanded={isProfileSheetOpen}
            aria-label={`Profile options for ${activeMember.name}. Tap to open or drag up to float.`}
            className={`touch-none relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-1 transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--theme-accent-text)] ${
              isProfileButtonActive
                ? 'text-[var(--theme-accent-text)]'
                : 'text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
            }`}
          >
            {isProfileButtonActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-2.5 h-0.5 rounded-b bg-[var(--theme-accent-text)]"
              />
            )}
            <MemberAvatar
              name={activeMember.name}
              src={activeMember.avatarUrl}
              size="xs"
              isOnline={isMemberOnline(activeMember, currentTimeMs)}
              className="!w-[18px] !h-[18px] !text-[8px]"
            />
            <span
              className={`text-[10px] leading-none tracking-tight whitespace-nowrap truncate max-w-full ${
                isProfileButtonActive ? 'font-semibold' : 'font-medium'
              }`}
            >
              Profile
            </span>
          </button>
        )}

        {BASE_MOBILE_NAV_ITEMS.slice(2).map(({ id, label, Icon }) => {
          const isActive =
            !isOverlayViewActive && !isProfileSheetOpen && activeTab === id;
          const showUnread = id === NavTab.MAIL && unreadMailCount > 0;
          const showFriendReqs =
            id === NavTab.FRIENDS && pendingFriendRequestsCount > 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setIsProfileSheetOpen(false);
                onSelectTab(id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-1 transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--theme-accent-text)] ${
                isActive
                  ? 'text-[var(--theme-accent-text)]'
                  : 'text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-2.5 h-0.5 rounded-b bg-[var(--theme-accent-text)]"
                />
              )}
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className="w-[18px] h-[18px]"
                  strokeWidth={isActive ? 2.25 : 1.75}
                  aria-hidden="true"
                />
                {showUnread && (
                  <span className="ml-1 font-mono text-[10px] font-semibold tabular-nums text-[var(--theme-accent-text)]">
                    {unreadMailCount}
                  </span>
                )}
                {showFriendReqs && (
                  <span className="ml-1 font-mono text-[10px] font-semibold tabular-nums text-[var(--theme-accent-text)]">
                    {pendingFriendRequestsCount}
                  </span>
                )}
              </span>
              <span
                className={`text-[10px] leading-none tracking-tight whitespace-nowrap truncate max-w-full ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
