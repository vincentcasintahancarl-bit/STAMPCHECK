import { useState } from 'react';
import { BellRing, BookOpen, Clock, NotebookPen, Target } from 'lucide-react';
import { COURSE_STRANDS, GRADE_LEVEL_OPTIONS } from '../data/seedData';
import {
  CourseStrand,
  DiscussionPost,
  GradeLevel,
  LessonUnit,
  MemberStudyGoal,
  PersonalNote,
  PomodoroCadenceId,
  PomodoroPhase,
  PomodoroState,
  PostKind,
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

type SidebarSectionTab = 'browse' | 'toolkit';
type ToolkitToolTab = 'timer' | 'goals' | 'notes' | 'reminders';
type TeacherToolkitTab = 'teaching' | 'notes';

interface SidebarProps {
  members: SchoolMember[];
  activeMember: SchoolMember;
  onOpenAccountInfo: (memberId: string) => void;
  posts: DiscussionPost[];
  selectedGrade: GradeLevel | 'all';
  onSelectGrade: (grade: GradeLevel | 'all') => void;
  selectedCourse: CourseStrand | 'all';
  onSelectCourse: (course: CourseStrand | 'all') => void;
  selectedLessonId: string | null;
  onClearLessonFilter: () => void;
  lessons: LessonUnit[];
  studyGoal: MemberStudyGoal;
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

export function Sidebar({
  members,
  activeMember,
  onOpenAccountInfo,
  posts,
  selectedGrade,
  onSelectGrade,
  selectedCourse,
  onSelectCourse,
  selectedLessonId,
  onClearLessonFilter,
  lessons,
  studyGoal,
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
}: SidebarProps) {
  const [sidebarTab, setSidebarTab] = useState<SidebarSectionTab>('browse');
  const [activeTool, setActiveTool] = useState<ToolkitToolTab>('timer');
  const [teacherTool, setTeacherTool] = useState<TeacherToolkitTab>('teaching');

  const isTeacher = activeMember.role === UserRole.TEACHER;
  const teacherCourse = resolveCourseStrand(activeMember.courseOrTrack);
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

  const openQuestionsCount = posts.filter(
    (p) => p.kind === PostKind.QUESTION && !p.replies.some((r) => r.isAccepted)
  ).length;
  const ideasCount = posts.filter((p) => p.kind === PostKind.IDEA).length;
  const resolvedCount = posts.filter(
    (p) => p.kind === PostKind.QUESTION && p.replies.some((r) => r.isAccepted)
  ).length;

  const activeRemindersCount = reminders.filter((r) => !r.isCompleted).length;
  const dueRemindersCount = reminders.filter(
    (r) => !r.isCompleted && r.dueAt <= currentTimeMs
  ).length;

  return (
    <aside className="w-full lg:w-[272px] shrink-0 space-y-2.5 lg:overflow-hidden">
      {/* Focused 2-Tab Sidebar Switcher */}
      <div
        role="tablist"
        aria-label="Sidebar workspace panels"
        className="grid grid-cols-2 gap-1 p-1 bg-[#EFE8D9] dark:bg-[#24201B] border border-[#E2D9C6] dark:border-[#3D362D] rounded-lg"
      >
        {(
          [
            { id: 'browse', label: 'Filters' },
            {
              id: 'toolkit',
              label: isTeacher ? 'Faculty' : 'Study Tools',
              badge: !isTeacher && dueRemindersCount > 0 ? dueRemindersCount : 0,
            },
          ] as { id: SidebarSectionTab; label: string; badge?: number }[]
        ).map((tab) => {
          const isActive = sidebarTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSidebarTab(tab.id)}
              className={`py-1.5 px-2.5 text-xs font-medium rounded-md transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                isActive
                  ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] shadow-xs border border-[#E2D9C6] dark:border-[#52483C]'
                  : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="font-mono text-[10px] tabular-nums text-[var(--theme-accent-text)]">
                  ({tab.badge})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Panel 1: Filters (Grade Level, Courses, Term Ledger) */}
      {sidebarTab === 'browse' && (
        <div className="space-y-2.5">
          <section className="heritage-card border rounded-lg p-3.5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display text-base font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                Grade Level
              </h2>
              {selectedGrade !== 'all' && (
                <button
                  type="button"
                  onClick={() => onSelectGrade('all')}
                  className="text-xs font-medium text-[var(--theme-accent-text)] hover:underline"
                >
                  All
                </button>
              )}
            </div>

            <label htmlFor="sidebar-grade-filter" className="sr-only">
              Filter posts by grade level
            </label>
            <select
              id="sidebar-grade-filter"
              value={selectedGrade}
              onChange={(e) =>
                onSelectGrade(e.target.value as GradeLevel | 'all')
              }
              className="w-full px-2.5 py-1.5 text-xs text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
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
          </section>

          <section className="heritage-card border rounded-lg p-3.5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display text-base font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                Courses
              </h2>
              {(selectedCourse !== 'all' || selectedLessonId) && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCourse('all');
                    onClearLessonFilter();
                  }}
                  className="text-xs font-medium text-[var(--theme-accent-text)] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            <ul className="space-y-0.5">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCourse('all');
                    onClearLessonFilter();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md transition-colors ${
                    selectedCourse === 'all' && !selectedLessonId
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] font-semibold'
                      : 'text-[#443D34] dark:text-[#E0D8CA] hover:bg-[#F5F0E6] dark:hover:bg-[#221E1A] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
                  }`}
                >
                  <span className="truncate">All Courses</span>
                  <span className="text-[11px] font-mono tabular-nums text-[#7A7063] dark:text-[#B8AFA0]">
                    {posts.length}
                  </span>
                </button>
              </li>

              {COURSE_STRANDS.map((strand) => {
                const count = posts.filter((p) => {
                  const author = members.find((m) => m.id === p.authorId);
                  return matchesCourseFilter(
                    p.courseOrTrack,
                    strand.id,
                    author?.courseOrTrack
                  );
                }).length;
                const isActive = selectedCourse === strand.id;
                return (
                  <li key={strand.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCourse(strand.id);
                        onClearLessonFilter();
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md transition-colors ${
                        isActive
                          ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] font-semibold'
                          : 'text-[#443D34] dark:text-[#E0D8CA] hover:bg-[#F5F0E6] dark:hover:bg-[#221E1A] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
                      }`}
                    >
                      <span className="truncate">{strand.shortLabel}</span>
                      <span className="text-[11px] font-mono tabular-nums text-[#7A7063] dark:text-[#B8AFA0]">
                        {count}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="heritage-card border rounded-lg px-3.5 py-2.5">
            <h2 className="sr-only">Term Ledger</h2>
            <dl className="grid grid-cols-3 gap-2 text-center divide-x divide-[#ECE5D5] dark:divide-[#342E26]">
              <div className="px-1">
                <dt className="text-[10px] uppercase tracking-wider text-[#6B6155] dark:text-[#B8AFA0]">
                  Open
                </dt>
                <dd className="font-mono text-sm font-semibold tabular-nums text-[var(--theme-accent-text)]">
                  {openQuestionsCount}
                </dd>
              </div>
              <div className="px-1">
                <dt className="text-[10px] uppercase tracking-wider text-[#6B6155] dark:text-[#B8AFA0]">
                  Resolved
                </dt>
                <dd className="font-mono text-sm font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA]">
                  {resolvedCount}
                </dd>
              </div>
              <div className="px-1">
                <dt className="text-[10px] uppercase tracking-wider text-[#6B6155] dark:text-[#B8AFA0]">
                  Ideas
                </dt>
                <dd className="font-mono text-sm font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA]">
                  {ideasCount}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      )}

      {/* Panel 2: Study Tools / Faculty */}
      {sidebarTab === 'toolkit' && (
        <div className="space-y-2.5">
          {isTeacher ? (
            <>
              <div
                role="group"
                aria-label="Faculty tools"
                className="grid grid-cols-2 gap-1 p-1 bg-[#F5F0E6] dark:bg-[#1E1A16] border border-[#E2D9C6] dark:border-[#3D362D] rounded-md"
              >
                <button
                  type="button"
                  onClick={() => setTeacherTool('teaching')}
                  aria-pressed={teacherTool === 'teaching'}
                  className={`py-1 px-2 text-xs font-medium rounded inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    teacherTool === 'teaching'
                      ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] border border-[#E2D9C6] dark:border-[#52483C]'
                      : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
                  }`}
                >
                  <BookOpen className="w-3 h-3" aria-hidden="true" />
                  <span>Teaching & Club</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTeacherTool('notes')}
                  aria-pressed={teacherTool === 'notes'}
                  className={`py-1 px-2 text-xs font-medium rounded inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    teacherTool === 'notes'
                      ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] border border-[#E2D9C6] dark:border-[#52483C]'
                      : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
                  }`}
                >
                  <NotebookPen className="w-3 h-3" aria-hidden="true" />
                  <span>Notes ({personalNotes.length})</span>
                </button>
              </div>

              {teacherTool === 'teaching' ? (
                <section className="heritage-card border rounded-lg p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-[#1C1917] dark:text-[#F7F3EA] flex items-center gap-1.5">
                      <BookOpen
                        className="w-4 h-4 text-[var(--theme-accent-text)]"
                        aria-hidden="true"
                      />
                      <span>Teaching & Club</span>
                    </h2>
                    {teacherCourse && (
                      <span className="text-xs font-semibold text-[var(--theme-accent-text)]">
                        {formatCourseShort(teacherCourse)}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B6155] dark:text-[#B8AFA0]">
                      Assigned Course
                    </p>
                    {teacherCourse ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCourse(teacherCourse);
                          onClearLessonFilter();
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-md border transition-colors text-left ${
                          selectedCourse === teacherCourse
                            ? 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent-border)] text-[var(--theme-accent-text)] font-semibold'
                            : 'bg-[#F5F0E6] dark:bg-[#221E1A] border-[#E2D9C6] dark:border-[#3D362D] text-[#1C1917] dark:text-[#F7F3EA] hover:border-[var(--theme-accent-border)]'
                        }`}
                      >
                        <span className="truncate">
                          {formatCourseFull(teacherCourse)}
                        </span>
                      </button>
                    ) : (
                      <p className="text-xs text-[#6B6155] dark:text-[#B8AFA0] px-2.5 py-1.5 rounded-md bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#E2D9C6] dark:border-[#3D362D]">
                        {activeMember.gradeOrDept || 'General Faculty'}
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-[#ECE5D5] dark:border-[#342E26] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B6155] dark:text-[#B8AFA0]">
                        Club You Monitor
                      </p>
                      {monitoredClub && (
                        <span className="text-[11px] font-mono tabular-nums text-[#6B6155] dark:text-[#B8AFA0]">
                          {monitoredClubMembers.length}{' '}
                          {monitoredClubMembers.length === 1
                            ? 'member'
                            : 'members'}
                        </span>
                      )}
                    </div>
                    <ClubBadge club={monitoredClub} size="sm" showEmpty />
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenAccountInfo(activeMember.id)}
                    className="w-full py-1.5 text-xs font-medium text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)] border border-[var(--theme-accent-border)] hover:bg-[var(--theme-accent-soft-hover)] rounded-md transition-colors"
                  >
                    Faculty Info & Club Roster
                  </button>
                </section>
              ) : (
                <PersonalNotes
                  activeMember={activeMember}
                  notes={personalNotes}
                  onAddNote={onAddPersonalNote}
                  onUpdateNote={onUpdatePersonalNote}
                  onDeleteNote={onDeletePersonalNote}
                  sidebarMode
                />
              )}
            </>
          ) : (
            <>
              <div
                role="group"
                aria-label="Study toolkit tools"
                className="grid grid-cols-4 gap-1 p-1 bg-[#F5F0E6] dark:bg-[#1E1A16] border border-[#E2D9C6] dark:border-[#3D362D] rounded-md"
              >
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
                    id: ToolkitToolTab;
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
                      aria-pressed={active}
                      className={`py-1 px-1 text-[11px] font-medium rounded inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] border border-[#E2D9C6] dark:border-[#52483C]'
                          : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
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
                  pomodoro={pomodoro}
                  isMuted={isTimerMuted}
                  onToggleMute={onToggleTimerMute}
                  onToggleRun={onToggleTimerRun}
                  onReset={onResetTimer}
                  onSelectPhase={onSelectTimerPhase}
                  onSkipPhase={onSkipTimerPhase}
                  onChangeCadence={onChangeTimerCadence}
                  sidebarMode
                />
              )}

              {activeTool === 'goals' && (
                <WeeklyStudyGoals
                  activeMember={activeMember}
                  lessons={lessons}
                  studyGoal={studyGoal}
                  onToggleLessonComplete={onToggleLessonComplete}
                  onUpdateWeeklyTarget={onUpdateWeeklyTarget}
                  onOpenAccountInfo={onOpenAccountInfo}
                  sidebarMode
                />
              )}

              {activeTool === 'notes' && (
                <PersonalNotes
                  activeMember={activeMember}
                  notes={personalNotes}
                  onAddNote={onAddPersonalNote}
                  onUpdateNote={onUpdatePersonalNote}
                  onDeleteNote={onDeletePersonalNote}
                  sidebarMode
                />
              )}

              {activeTool === 'reminders' && (
                <StudyReminders
                  reminders={reminders}
                  currentTimeMs={currentTimeMs}
                  onAddReminder={onAddReminder}
                  onToggleReminderComplete={onToggleReminderComplete}
                  onSnoozeReminder={onSnoozeReminder}
                  onDeleteReminder={onDeleteReminder}
                  sidebarMode
                />
              )}
            </>
          )}
        </div>
      )}
    </aside>
  );
}
