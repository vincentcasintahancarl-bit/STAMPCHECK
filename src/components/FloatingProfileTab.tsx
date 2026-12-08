import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Flame,
  GripVertical,
  LogOut,
  RotateCcw,
  Shield,
  Target,
  User,
  UserCog,
  X,
} from 'lucide-react';
import {
  LessonUnit,
  MemberStreak,
  MemberStudyGoal,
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

const POSITION_STORAGE_KEY = 'studycommons_floating_profile_pos_v1';
const EDGE_MARGIN = 12;

interface FloatingPos {
  x: number;
  y: number;
}

interface FloatingProfileTabProps {
  members: SchoolMember[];
  activeMember: SchoolMember;
  isAppOwner?: boolean;
  userEmail?: string | null;
  lessons: LessonUnit[];
  studyGoal: MemberStudyGoal;
  memberStreak: MemberStreak;
  currentTimeMs: number;
  isHidden?: boolean;
  isDockedOnMobile?: boolean;
  onHide: () => void;
  onDockToMobileNav?: () => void;
  onMobileDragStateChange?: (state: {
    isDragging: boolean;
    isNearDock: boolean;
  }) => void;
  onOpenAccountInfo: (memberId: string) => void;
  onOpenEditAccount: () => void;
  onSignOut: () => void;
}

function getDefaultPosition(tabWidth: number, tabHeight: number): FloatingPos {
  if (typeof window === 'undefined') {
    return { x: 24, y: 84 };
  }
  const isMobile = window.innerWidth < 768;
  const bottomReserve = isMobile ? 64 : 20;
  return {
    x: Math.max(EDGE_MARGIN, window.innerWidth - tabWidth - 16),
    y: Math.max(60, window.innerHeight - tabHeight - bottomReserve),
  };
}

function clampToViewport(
  pos: FloatingPos,
  tabWidth: number,
  tabHeight: number,
  allowBottomDock = false
): FloatingPos {
  if (typeof window === 'undefined') return pos;
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - tabWidth - EDGE_MARGIN);
  const topMin = window.innerWidth >= 768 ? 72 : 56;
  const bottomReserve =
    window.innerWidth < 768 ? (allowBottomDock ? 4 : 60) : EDGE_MARGIN;
  const maxY = Math.max(
    topMin,
    window.innerHeight - tabHeight - bottomReserve
  );
  return {
    x: Math.min(Math.max(EDGE_MARGIN, pos.x), maxX),
    y: Math.min(Math.max(topMin, pos.y), maxY),
  };
}

function isWithinMobileDockZone(
  clientY: number,
  clampedY: number,
  tabHeight: number
): boolean {
  if (typeof window === 'undefined' || window.innerWidth >= 768) {
    return false;
  }
  return (
    clientY >= window.innerHeight - 88 ||
    clampedY + tabHeight >= window.innerHeight - 54
  );
}

function loadSavedPosition(): FloatingPos | null {
  try {
    const raw = localStorage.getItem(POSITION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FloatingPos>;
    if (
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.y)
    ) {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function savePosition(pos: FloatingPos): void {
  try {
    localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // Ignore storage quota errors
  }
}

export function FloatingProfileTab({
  members,
  activeMember,
  isAppOwner = false,
  userEmail,
  lessons,
  studyGoal,
  memberStreak,
  currentTimeMs,
  isHidden = false,
  isDockedOnMobile = false,
  onHide,
  onDockToMobileNav,
  onMobileDragStateChange,
  onOpenAccountInfo,
  onOpenEditAccount,
  onSignOut,
}: FloatingProfileTabProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tabRowRef = useRef<HTMLDivElement | null>(null);

  const [isExpanded, setIsExpanded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isNearMobileDock, setIsNearMobileDock] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [position, setPosition] = useState<FloatingPos>(() => {
    const saved = loadSavedPosition();
    if (saved) {
      return clampToViewport(saved, 224, 50);
    }
    return getDefaultPosition(224, 50);
  });

  const dragStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    hasMoved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const scrollTimerRef = useRef<number | null>(null);

  const getTabDimensions = useCallback(() => {
    const rect = tabRowRef.current?.getBoundingClientRect();
    return {
      width: rect && rect.width > 40 ? rect.width : 252,
      height: rect && rect.height > 24 ? rect.height : 50,
    };
  }, []);

  // Re-clamp on mount, visibility change, and window resize so the floating tab never leaves the viewport
  useEffect(() => {
    if (isHidden) return;
    const syncViewportBounds = () => {
      const { width, height } = getTabDimensions();
      setPosition((prev) => clampToViewport(prev, width, height));
    };

    syncViewportBounds();
    window.addEventListener('resize', syncViewportBounds);
    return () => window.removeEventListener('resize', syncViewportBounds);
  }, [getTabDimensions, isHidden, isDockedOnMobile]);

  // Subtle visual lift while user scrolls any scrollable region
  useEffect(() => {
    const handleScrollActivity = () => {
      setIsScrolling(true);
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      scrollTimerRef.current = window.setTimeout(() => {
        setIsScrolling(false);
        scrollTimerRef.current = null;
      }, 220);
    };

    window.addEventListener('scroll', handleScrollActivity, {
      capture: true,
      passive: true,
    });
    return () => {
      window.removeEventListener('scroll', handleScrollActivity, {
        capture: true,
      });
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  // Close expanded drawer on outside click or Escape
  useEffect(() => {
    if (!isExpanded) return;

    const handlePointerDownOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsExpanded(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsExpanded(false);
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
  }, [isExpanded]);

  const handleDragPointerDown = (
    event: React.PointerEvent<HTMLElement>
  ) => {
    if (event.button !== 0) return;
    suppressClickRef.current = false;
    dragStateRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: position.x,
      originY: position.y,
      hasMoved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleDragPointerMove = (
    event: React.PointerEvent<HTMLElement>
  ) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startClientX;
    const dy = event.clientY - drag.startClientY;

    if (!drag.hasMoved && Math.hypot(dx, dy) >= 5) {
      drag.hasMoved = true;
      suppressClickRef.current = true;
      setIsDragging(true);
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        onMobileDragStateChange?.({ isDragging: true, isNearDock: false });
      }
    }

    if (drag.hasMoved) {
      const { width, height } = getTabDimensions();
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      const clamped = clampToViewport(
        { x: drag.originX + dx, y: drag.originY + dy },
        width,
        height,
        isMobile && Boolean(onDockToMobileNav)
      );
      setPosition(clamped);

      if (isMobile && onDockToMobileNav) {
        const nearDock = isWithinMobileDockZone(
          event.clientY,
          clamped.y,
          height
        );
        setIsNearMobileDock(nearDock);
        onMobileDragStateChange?.({ isDragging: true, isNearDock: nearDock });
      }
    }
  };

  const finishDrag = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (drag.hasMoved) {
      const { width, height } = getTabDimensions();
      const dx = event.clientX - drag.startClientX;
      const dy = event.clientY - drag.startClientY;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      const dragClamped = clampToViewport(
        { x: drag.originX + dx, y: drag.originY + dy },
        width,
        height,
        isMobile && Boolean(onDockToMobileNav)
      );
      const shouldDock =
        isMobile &&
        Boolean(onDockToMobileNav) &&
        isWithinMobileDockZone(event.clientY, dragClamped.y, height);

      if (shouldDock) {
        const restingPos = getDefaultPosition(width, height);
        setPosition(restingPos);
        savePosition(restingPos);
        setIsExpanded(false);
        setIsNearMobileDock(false);
        onMobileDragStateChange?.({ isDragging: false, isNearDock: false });
        onDockToMobileNav?.();
      } else {
        const finalPos = clampToViewport(
          { x: drag.originX + dx, y: drag.originY + dy },
          width,
          height,
          false
        );
        setPosition(finalPos);
        savePosition(finalPos);
        setIsNearMobileDock(false);
        onMobileDragStateChange?.({ isDragging: false, isNearDock: false });
      }

      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }

    dragStateRef.current = null;
    setIsDragging(false);
  };

  const handleTabClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setIsExpanded((prev) => !prev);
  };

  const handleResetPosition = () => {
    const { width, height } = getTabDimensions();
    const fallbackPos = getDefaultPosition(width, height);
    setPosition(fallbackPos);
    savePosition(fallbackPos);
  };

  const handleHideTab = () => {
    setIsExpanded(false);
    onHide();
  };

  if (isHidden) {
    return null;
  }

  const isTeacher = activeMember.role === UserRole.TEACHER;
  const monitoredClub = isTeacher
    ? getTeacherMonitoredClub(activeMember)
    : undefined;
  const monitoredClubMembers = monitoredClub
    ? members.filter(
        (m) =>
          m.id !== activeMember.id &&
          m.club?.trim().toLowerCase() === monitoredClub.toLowerCase()
      )
    : [];

  const validLessonIds = new Set(lessons.map((l) => l.id));
  const completedGoalsCount = studyGoal.completedLessonIds.filter((id) =>
    validLessonIds.has(id)
  ).length;
  const weeklyTarget = Math.max(1, studyGoal.weeklyTarget);

  const openUpward =
    typeof window !== 'undefined' ? position.y > window.innerHeight * 0.48 : true;
  const alignRight =
    typeof window !== 'undefined' ? position.x > window.innerWidth * 0.5 : true;

  return (
    <div
      ref={containerRef}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
      }}
      className={`fixed left-0 top-0 z-40 select-none ${
        isDockedOnMobile ? 'hidden md:block' : ''
      } ${
        isDragging ? 'transition-none' : 'transition-transform duration-150 ease-out'
      }`}
    >
      {/* Expanded Floating Profile Panel */}
      {isExpanded && (
        <section
          aria-label="Floating profile menu"
          className={`absolute w-[280px] max-w-[calc(100vw-24px)] rounded-xl border border-[#D8CEBA] dark:border-[#4A4137] bg-[#FFFDF8]/98 dark:bg-[#161412]/98 backdrop-blur-md shadow-xl overflow-hidden ${
            openUpward ? 'bottom-[calc(100%+8px)]' : 'top-[calc(100%+8px)]'
          } ${alignRight ? 'right-0' : 'left-0'}`}
        >
          {/* Draggable Card Header */}
          <div
            onPointerDown={handleDragPointerDown}
            onPointerMove={handleDragPointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            className="touch-none cursor-grab active:cursor-grabbing px-3 py-2 bg-[#F5F0E6] dark:bg-[#221E1A] border-b border-[#E2D9C6] dark:border-[#3D362D] flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#574F45] dark:text-[#CEC5B6]">
              <GripVertical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Profile Tab · Drag to move</span>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={handleResetPosition}
                title="Reset tab position"
                aria-label="Reset floating profile tab position"
                className="p-1 rounded text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA] hover:bg-[#EAE2D1] dark:hover:bg-[#312B25] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={handleHideTab}
                title="Hide profile tab"
                aria-label="Hide floating profile tab"
                className="inline-flex items-center gap-1 px-1.5 py-1 rounded text-[11px] font-medium text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA] hover:bg-[#EAE2D1] dark:hover:bg-[#312B25] transition-colors whitespace-nowrap"
              >
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setIsExpanded(false)}
                aria-label="Minimize floating profile tab"
                className="p-1 rounded text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA] hover:bg-[#EAE2D1] dark:hover:bg-[#312B25] transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Identity Summary */}
            <div className="flex items-start gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsExpanded(false);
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

            {/* Quick Ledger Metrics */}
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
                      {memberStreak.currentStreak}d
                    </dd>
                  </div>
                  <div className="px-1">
                    <dt className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0] flex items-center justify-center gap-1">
                      <CalendarCheck className="w-3 h-3 text-[var(--theme-accent-text)]" aria-hidden="true" />
                      <span>Opened</span>
                    </dt>
                    <dd className="font-mono text-xs font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA] mt-0.5">
                      {memberStreak.totalDaysOpened}d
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

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#ECE5D5] dark:border-[#342E26]">
              <button
                type="button"
                onClick={() => {
                  setIsExpanded(false);
                  onOpenAccountInfo(activeMember.id);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>View Profile</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsExpanded(false);
                  onOpenEditAccount();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] hover:bg-[#ECE5D5] dark:hover:bg-[#2C2721] rounded-md transition-colors whitespace-nowrap"
              >
                <UserCog className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Edit</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsExpanded(false);
                onSignOut();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#7C1D1D] dark:text-[#FCA5A5] bg-[#FAF3F1] dark:bg-[#2D1414] border border-[#E5C9C5] dark:border-[#7F3232] hover:opacity-90 rounded-md transition-opacity whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </section>
      )}

      {/* Draggable Floating Profile Tab */}
      <div
        ref={tabRowRef}
        className={`flex items-center rounded-xl border bg-[#FFFDF8]/95 dark:bg-[#161412]/95 backdrop-blur-md transition-all duration-150 max-w-[210px] sm:max-w-[270px] ${
          isNearMobileDock
            ? 'scale-90 opacity-90 border-[var(--theme-accent)] shadow-2xl ring-2 ring-[var(--theme-accent)]'
            : isDragging
              ? 'border-[var(--theme-accent-border)] shadow-2xl ring-2 ring-[var(--theme-accent-border)]'
              : isExpanded
                ? 'border-[var(--theme-accent-border)] shadow-xl'
                : isScrolling
                  ? 'border-[#CBBFA8] dark:border-[#635648] shadow-xl'
                  : 'border-[#D8CEBA] dark:border-[#4A4137] shadow-lg hover:border-[var(--theme-accent-border)]'
        }`}
      >
        <button
          type="button"
          onPointerDown={handleDragPointerDown}
          onPointerMove={handleDragPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onClick={handleTabClick}
          aria-expanded={isExpanded}
          aria-label={`Profile tab for ${activeMember.name}. Click to open or drag to reposition while scrolling.`}
          title="Click to open profile · Drag anywhere while scrolling"
          className={`touch-none flex items-center gap-1.5 sm:gap-2 pl-1.5 pr-1.5 py-1 sm:pl-2 sm:pr-2 sm:py-1.5 min-w-0 flex-1 rounded-l-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)] ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <GripVertical
            className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#8C7F6D] dark:text-[#9C9385] shrink-0"
            aria-hidden="true"
          />

          <MemberAvatar
            name={activeMember.name}
            src={activeMember.avatarUrl}
            size="sm"
            isOnline={isMemberOnline(activeMember, currentTimeMs)}
          />

          <span className="min-w-0 flex-1 text-left">
            <span className="flex items-center gap-1 min-w-0">
              <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA] truncate">
                {activeMember.name}
              </span>
              <MemberRoleBadge
                role={activeMember.role}
                isOwner={activeMember.isOwner || isAppOwner}
                isMonitor={activeMember.isMonitor}
                size="xs"
              />
            </span>
            <span className="block text-[10px] font-mono tabular-nums text-[#6B6155] dark:text-[#B8AFA0] truncate">
              @{getMemberUsername(activeMember.name, activeMember.username)}
              {activeMember.courseOrTrack
                ? ` · ${formatCourseShort(activeMember.courseOrTrack)}`
                : ''}
              {!isTeacher ? ` · ${memberStreak.currentStreak}d` : ''}
            </span>
          </span>

          {isExpanded ? (
            <ChevronDown
              className="w-3.5 h-3.5 text-[var(--theme-accent-text)] shrink-0"
              aria-hidden="true"
            />
          ) : (
            <ChevronUp
              className="w-3.5 h-3.5 text-[#6B6155] dark:text-[#B8AFA0] shrink-0"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleHideTab}
          aria-label="Hide floating profile tab"
          title="Hide profile tab"
          className="px-2 self-stretch inline-flex items-center justify-center rounded-r-xl border-l border-[#ECE5D5] dark:border-[#342E26] text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA] hover:bg-[#F5F0E6] dark:hover:bg-[#221E1A] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)]"
        >
          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
