import { useState } from 'react';
import {
  BellRing,
  BookOpen,
  Clock,
  Flame,
  NotebookPen,
  Shield,
  SlidersHorizontal,
  Target,
  Wrench,
  X,
} from 'lucide-react';
import { COURSE_STRANDS, GRADE_LEVEL_OPTIONS } from '../data/seedData';
import {
  CourseStrand,
  DiscussionPost,
  GradeLevel,
  LessonUnit,
  MemberStreak,
  MemberStudyGoal,
  PersonalNote,
  PomodoroCadenceId,
  PomodoroPhase,
  PomodoroState,
  SchoolMember,
  StudyReminder,
  UserRole,
} from '../types/school';
import {
  formatCourseFull,
  formatCourseShort,
  getTeacherMonitoredClub,
  matchesCourseFilter,
  resolveCourseStrand,
} from '../utils/storage';
import { ClubBadge } from './ClubBadge';
import { PersonalNotes } from './PersonalNotes';
import { StudyReminders } from './StudyReminders';
import { StudyTimer } from './StudyTimer';
import { WeeklyStudyGoals } from './WeeklyStudyGoals';

type MobileDrawerPanel = 'none' | 'filters' | 'tools';
type MobileToolTab = 'timer' | 'goals' | 'notes' | 'reminders';
type MobileTeacherTab = 'teaching' | 'notes';

interface MobileWorkspaceBarProps {
  members: SchoolMember[];
  activeMember: SchoolMember;
  posts: DiscussionPost[];
  selectedGrade: GradeLevel | 'all';
  selectedCourse: CourseStrand | 'all';
  selectedLessonId: string | null;
  showFeedFilters: boolean;
  isCollapsed?: boolean;
  onOpenAccountInfo: (memberId: string) => void;
  onSelectGrade: (grade: GradeLevel | 'all') => void;
  onSelectCourse: (course: CourseStrand | 'all') => void;
  onClearLessonFilter: () => void;
  lessons: LessonUnit[];
  studyGoal: MemberStudyGoal;
  memberStreak: MemberStreak;
  onToggleLessonComplete: (lessonId: string) => void;
  onUpdateWeeklyTarget: (target: number) => void;
  pomodoro: PomodoroState;
  isTimerMuted: boolean;
  onToggleTimerMute: () => void;
  onToggleTimerRun: () => void;
  onResetTimer: () => void;
  onSelectTimerPhase: (phase: PomodoroPhase) => void;
  onSkipTimerPhase: () => void;
  onChangeTimerCadence: (cadenceId: PomodoroCadenceId) => void;
  personalNotes: PersonalNote[];
  onAddPersonalNote: (
    content: string,
    courseOrTrack: CourseStrand | 'general'
  ) => void;
  onUpdatePersonalNote: (noteId: string, content: string) => void;
  onDeletePersonalNote: (noteId: string) => void;
  reminders: StudyReminder[];
  currentTimeMs: number;
  onAddReminder: (
    title: string,
    courseOrTrack: CourseStrand | 'general',
    dueAt: number
  ) => void;
  onToggleReminderComplete: (reminderId: string) => void;
  onSnoozeReminder: (reminderId: string, minutes?: number) => void;
  onDeleteReminder: (reminderId: string) => void;
}

export function MobileWorkspaceBar({
  members,
  activeMember,
  posts,
  selectedGrade,
  selectedCourse,
  selectedLessonId,
  showFeedFilters,
  isCollapsed = false,
  onOpenAccountInfo,
  onSelectGrade,
  onSelectCourse,
  onClearLessonFilter,
  lessons,
  studyGoal,
  memberStreak,
  onToggleLessonComplete,
  onUpdateWeeklyTarget,
  pomodoro,
  isTimerMuted,
  onToggleTimerMute,
  onToggleTimerRun,
  onResetTimer,
  onSelectTimerPhase,
  onSkipTimerPhase,
  onChangeTimerCadence,
  personalNotes,
  onAddPersonalNote,
  onUpdatePersonalNote,
  onDeletePersonalNote,
  reminders,
  currentTimeMs,
  onAddReminder,
  onToggleReminderComplete,
  onSnoozeReminder,
  onDeleteReminder,
}: MobileWorkspaceBarProps) {
  const [openPanel, setOpenPanel] = useState<MobileDrawerPanel>('none');
  const [activeTool, setActiveTool] = useState<MobileToolTab>('timer');
  const [teacherTool, setTeacherTool] = useState<MobileTeacherTab>('teaching');

  const isTeacher = activeMember.role === UserRole.TEACHER;
  const teacherCourse = resolveCourseStrand(activeMember.courseOrTrack);
  const monitoredClub = isTeacher
    ? getTeacherMonitoredClub(activeMember)
    : undefined;
  const monitoredClubMembersCount = monitoredClub
    ? members.filter(
        (m) =>
          m.id !== activeMember.id &&
          m.club?.trim().toLowerCase() === monitoredClub.toLowerCase()
      ).length
    : 0;

  const validLessonIds = new Set(lessons.map((l) => l.id));
  const completedCount = studyGoal.completedLessonIds.filter((id) =>
    validLessonIds.has(id)
  ).length;
  const targetCount = Math.max(1, studyGoal.weeklyTarget);

  const activeRemindersCount = reminders.filter((r) => !r.isCompleted).length;
  const dueRemindersCount = reminders.filter(
    (r) => !r.isCompleted && r.dueAt <= currentTimeMs
  ).length;

  const activeFiltersCount =
    (selectedGrade !== 'all' ? 1 : 0) +
    (selectedCourse !== 'all' ? 1 : 0) +
    (selectedLessonId ? 1 : 0);

  const togglePanel = (panel: Exclude<MobileDrawerPanel, 'none'>) => {
    setOpenPanel((prev) => (prev === panel ? 'none' : panel));
  };

  if (isCollapsed) {
    return null;
  }

  return (
    <div className="lg:hidden space-y-2 mb-2.5">
      {/* Sleek 2-Shortcut Mobile Bar */}
      <div className="heritage-card border rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-1.5 text-[11px]">
          {activeMember.courseOrTrack && (
            <>
              <span className="font-semibold text-[var(--theme-accent-text)] shrink-0">
                {formatCourseShort(activeMember.courseOrTrack)}
              </span>
              <span className="text-[#8C7F6D] shrink-0" aria-hidden="true">
                ·
              </span>
            </>
          )}
          {isTeacher ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] dark:text-[#F7F3EA] truncate">
              <Shield
                className="w-3.5 h-3.5 text-[var(--theme-accent-text)] shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">
                {monitoredClub
                  ? `${monitoredClub} (${monitoredClubMembersCount})`
                  : activeMember.gradeOrDept || 'Faculty'}
              </span>
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 font-mono tabular-nums text-[#1C1917] dark:text-[#F7F3EA]"
              title={`${memberStreak.currentStreak}-day streak · ${completedCount}/${targetCount} weekly goals`}
            >
              <Flame
                className="w-3.5 h-3.5 text-[#8C6D3B] dark:text-[#D4B475] shrink-0"
                aria-hidden="true"
              />
              <span className="font-semibold">{memberStreak.currentStreak}d</span>
              <span className="text-[#8C7F6D]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#574F45] dark:text-[#CEC5B6]">
                {completedCount}/{targetCount} goals
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {showFeedFilters && (
            <button
              type="button"
              onClick={() => togglePanel('filters')}
              aria-expanded={openPanel === 'filters'}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[32px] text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap ${
                openPanel === 'filters' || activeFiltersCount > 0
                  ? 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent-border)] text-[var(--theme-accent-text)]'
                  : 'bg-[#FFFDF8] dark:bg-[#1C1916] border-[#D8CEBA] dark:border-[#4A4137] text-[#443D34] dark:text-[#E5DEC9]'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="font-mono text-[10px] font-semibold tabular-nums">
                  ({activeFiltersCount})
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => togglePanel('tools')}
            aria-expanded={openPanel === 'tools'}
            className={`inline-flex items-center gap-1 px-2.5 min-h-[32px] text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap ${
              openPanel === 'tools'
                ? 'bg-[#1C1917] dark:bg-[#F7F3EA] border-[#1C1917] dark:border-[#F7F3EA] text-[#FFFDF8] dark:text-[#161412]'
                : 'bg-[#FFFDF8] dark:bg-[#1C1916] border-[#D8CEBA] dark:border-[#4A4137] text-[#443D34] dark:text-[#E5DEC9]'
            }`}
          >
            <Wrench className="w-3 h-3" aria-hidden="true" />
            <span>{isTeacher ? 'Faculty' : 'Tools'}</span>
            {!isTeacher && dueRemindersCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[var(--theme-accent)] text-[#FFFDF8] font-mono text-[10px] font-semibold">
                {dueRemindersCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Filters Shortcut Panel */}
      {openPanel === 'filters' && showFeedFilters && (
        <div className="heritage-card border rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
              Filter by Grade &amp; Course
            </h2>
            <div className="flex items-center gap-2">
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectGrade('all');
                    onSelectCourse('all');
                    onClearLessonFilter();
                  }}
                  className="text-xs font-medium text-[var(--theme-accent-text)] hover:underline"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpenPanel('none')}
                aria-label="Close filters"
                className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#6B6155] dark:text-[#B8AFA0] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">

            <div>
              <label
                htmlFor="mobile-grade-filter"
                className="block text-[11px] font-medium text-[#574F45] dark:text-[#CEC5B6] mb-1"
              >
                Grade Level
              </label>
              <select
                id="mobile-grade-filter"
                value={selectedGrade}
                onChange={(e) =>
                  onSelectGrade(e.target.value as GradeLevel | 'all')
                }
                className="w-full px-3 min-h-[40px] text-xs font-medium text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
              >
                <option value="all">All Grades (11–12) ({posts.length})</option>
                {GRADE_LEVEL_OPTIONS.map((grade) => {
                  const count = posts.filter((p) => p.gradeLevel === grade).length;
                  return (
                    <option key={grade} value={grade}>
                      {grade} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label
                htmlFor="mobile-course-filter"
                className="block text-[11px] font-medium text-[#574F45] dark:text-[#CEC5B6] mb-1"
              >
                Course / Strand
              </label>
              <select
                id="mobile-course-filter"
                value={selectedCourse}
                onChange={(e) =>
                  onSelectCourse(e.target.value as CourseStrand | 'all')
                }
                className="w-full px-3 min-h-[40px] text-xs font-medium text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
              >
                <option value="all">All Courses ({posts.length})</option>
                {COURSE_STRANDS.map((strand) => {
                  const count = posts.filter((p) => {
                    const author = members.find((m) => m.id === p.authorId);
                    return matchesCourseFilter(
                      p.courseOrTrack,
                      strand.id,
                      author?.courseOrTrack
                    );
                  }).length;
                  return (
                    <option key={strand.id} value={strand.id}>
                      {strand.shortLabel} ({count})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Tabbed Study Tools / Faculty Shortcut Panel */}
      {openPanel === 'tools' && (
        <div className="heritage-card border rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
              {isTeacher ? 'Faculty Workspace' : 'Study Tools'}
            </h2>
            <button
              type="button"
              onClick={() => setOpenPanel('none')}
              aria-label="Close tools"
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#6B6155] dark:text-[#B8AFA0] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {isTeacher ? (
            <>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F0E6] dark:bg-[#1E1A16] border border-[#E2D9C6] dark:border-[#3D362D] rounded-lg">
                <button
                  type="button"
                  onClick={() => setTeacherTool('teaching')}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                    teacherTool === 'teaching'
                      ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] border border-[#E2D9C6] dark:border-[#52483C]'
                      : 'text-[#574F45] dark:text-[#CEC5B6]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Teaching &amp; Club</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTeacherTool('notes')}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                    teacherTool === 'notes'
                      ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] border border-[#E2D9C6] dark:border-[#52483C]'
                      : 'text-[#574F45] dark:text-[#CEC5B6]'
                  }`}
                >
                  <NotebookPen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Notes ({personalNotes.length})</span>
                </button>
              </div>

              {teacherTool === 'teaching' ? (
                <div className="p-3 rounded-lg bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#E2D9C6] dark:border-[#3D362D] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                      Assigned Course
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenPanel('none');
                        onOpenAccountInfo(activeMember.id);
                      }}
                      className="text-[11px] font-medium text-[var(--theme-accent-text)] hover:underline"
                    >
                      Faculty Info
                    </button>
                  </div>
                  {teacherCourse ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCourse(teacherCourse);
                        onClearLessonFilter();
                        setOpenPanel('none');
                      }}
                      className="w-full text-left px-2.5 py-1.5 text-xs font-medium rounded border bg-[#FFFDF8] dark:bg-[#161412] border-[#DDD4C0] dark:border-[#4A4137] text-[var(--theme-accent-text)] hover:border-[var(--theme-accent-border)] transition-colors"
                    >
                      {formatCourseFull(teacherCourse)}
                    </button>
                  ) : (
                    <p className="text-xs text-[#574F45] dark:text-[#CEC5B6]">
                      {activeMember.gradeOrDept || 'General Faculty'}
                    </p>
                  )}
                  <div className="pt-2 border-t border-[#E2D9C6] dark:border-[#3D362D] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#574F45] dark:text-[#CEC5B6]">
                      Club Monitored:
                    </span>
                    <ClubBadge club={monitoredClub} size="xs" showEmpty />
                  </div>
                </div>
              ) : (
                <PersonalNotes
                  compact
                  activeMember={activeMember}
                  notes={personalNotes}
                  onAddNote={onAddPersonalNote}
                  onUpdateNote={onUpdatePersonalNote}
                  onDeleteNote={onDeletePersonalNote}
                />
              )}
            </>
          ) : (
            <>
              <div className="grid grid-cols-4 gap-1 p-1 bg-[#F5F0E6] dark:bg-[#1E1A16] border border-[#E2D9C6] dark:border-[#3D362D] rounded-lg">
                {(
                  [
                    { id: 'timer', label: 'Timer', Icon: Clock },
                    { id: 'goals', label: 'Goals', Icon: Target },
                    { id: 'notes', label: 'Notes', Icon: NotebookPen },
                    {
                      id: 'reminders',
                      label: 'Alerts',
                      Icon: BellRing,
                      count: activeRemindersCount,
                    },
                  ] as {
                    id: MobileToolTab;
                    label: string;
                    Icon: typeof Clock;
                    count?: number;
                  }[]
                ).map((item) => {
                  const Icon = item.Icon;
                  const active = activeTool === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTool(item.id)}
                      className={`py-1.5 px-1 text-[11px] font-medium rounded-md inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] border border-[#E2D9C6] dark:border-[#52483C]'
                          : 'text-[#574F45] dark:text-[#CEC5B6]'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                      {item.count !== undefined && item.count > 0 && (
                        <span className="font-mono text-[10px]">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {activeTool === 'timer' && (
                <StudyTimer
                  compact
                  pomodoro={pomodoro}
                  isMuted={isTimerMuted}
                  onToggleMute={onToggleTimerMute}
                  onToggleRun={onToggleTimerRun}
                  onReset={onResetTimer}
                  onSelectPhase={onSelectTimerPhase}
                  onSkipPhase={onSkipTimerPhase}
                  onChangeCadence={onChangeTimerCadence}
                />
              )}

              {activeTool === 'goals' && (
                <WeeklyStudyGoals
                  compact
                  activeMember={activeMember}
                  lessons={lessons}
                  studyGoal={studyGoal}
                  onToggleLessonComplete={onToggleLessonComplete}
                  onUpdateWeeklyTarget={onUpdateWeeklyTarget}
                  onOpenAccountInfo={(id) => {
                    setOpenPanel('none');
                    onOpenAccountInfo(id);
                  }}
                />
              )}

              {activeTool === 'notes' && (
                <PersonalNotes
                  compact
                  activeMember={activeMember}
                  notes={personalNotes}
                  onAddNote={onAddPersonalNote}
                  onUpdateNote={onUpdatePersonalNote}
                  onDeleteNote={onDeletePersonalNote}
                />
              )}

              {activeTool === 'reminders' && (
                <StudyReminders
                  compact
                  reminders={reminders}
                  currentTimeMs={currentTimeMs}
                  onAddReminder={onAddReminder}
                  onToggleReminderComplete={onToggleReminderComplete}
                  onSnoozeReminder={onSnoozeReminder}
                  onDeleteReminder={onDeleteReminder}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
