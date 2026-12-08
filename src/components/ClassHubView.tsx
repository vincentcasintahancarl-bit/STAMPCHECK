import { BookOpen, Calendar } from 'lucide-react';
import {
  DiscussionPost,
  GradeLevel,
  LessonUnit,
  PostKind,
  SchoolEvent,
  SchoolEventCategory,
  SchoolMember,
  SubjectId,
} from '../types/school';
import { EventsView } from './EventsView';
import { LessonsView } from './LessonsView';

export type ClassHubSection = 'lessons' | 'events';

interface ClassHubViewProps {
  section: ClassHubSection;
  onChangeSection: (section: ClassHubSection) => void;
  lessons: LessonUnit[];
  posts: DiscussionPost[];
  events: SchoolEvent[];
  members: SchoolMember[];
  activeMember: SchoolMember;
  canManageEvents?: boolean;
  currentTimeMs: number;
  initialOpenEventComposer?: boolean;
  onConsumeOpenEventComposer?: () => void;
  onViewLessonFeed: (lesson: LessonUnit) => void;
  onStartPostForLesson: (lesson: LessonUnit, kind: PostKind) => void;
  onAddLesson: (payload: {
    subjectId: SubjectId;
    unitNumber: string;
    title: string;
    summary: string;
    teacherName: string;
    courseOrTrack?: string;
  }) => void;
  onAddEvent: (payload: {
    title: string;
    description: string;
    category: SchoolEventCategory;
    subjectId: SubjectId | 'all';
    gradeLevel: GradeLevel | 'All Grades';
    courseOrTrack?: string;
    startsAt: number;
    location: string;
    clubName?: string;
  }) => void;
  onToggleRsvp: (eventId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  onOpenMemberInfo: (memberId: string) => void;
}

export function ClassHubView({
  section,
  onChangeSection,
  lessons,
  posts,
  events,
  members,
  activeMember,
  canManageEvents,
  currentTimeMs,
  initialOpenEventComposer = false,
  onConsumeOpenEventComposer,
  onViewLessonFeed,
  onStartPostForLesson,
  onAddLesson,
  onAddEvent,
  onToggleRsvp,
  onDeleteEvent,
  onOpenMemberInfo,
}: ClassHubViewProps) {
  const upcomingEventsCount = events.filter(
    (ev) => ev.startsAt >= currentTimeMs - 2 * 60 * 60 * 1000
  ).length;

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div>
          <p className="heritage-eyebrow text-[10px] sm:text-[11px] mb-0.5">Curriculum &amp; Schedule</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#F7F3EA] text-balance">
            Classes &amp; School Events
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#574F45] dark:text-[#CEC5B6]">
            Explore lesson units by course or RSVP to upcoming study workshops and club events.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Classes and events sections"
          className="flex items-center gap-1 p-1 bg-[#EFE8D9] dark:bg-[#24201B] border border-[#E2D9C6] dark:border-[#3D362D] rounded-lg w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'lessons'}
            onClick={() => onChangeSection('lessons')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              section === 'lessons'
                ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] shadow-xs border border-[#E2D9C6] dark:border-[#52483C]'
                : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lessons</span>
            <span className="font-mono text-[11px] opacity-80">
              ({lessons.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'events'}
            onClick={() => onChangeSection('events')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              section === 'events'
                ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] shadow-xs border border-[#E2D9C6] dark:border-[#52483C]'
                : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Events</span>
            {upcomingEventsCount > 0 && (
              <span className="font-mono text-[11px] opacity-80">
                ({upcomingEventsCount})
              </span>
            )}
          </button>
        </div>
      </div>

      {section === 'lessons' ? (
        <LessonsView
          embedded
          lessons={lessons}
          posts={posts}
          activeMember={activeMember}
          onViewLessonFeed={onViewLessonFeed}
          onStartPostForLesson={onStartPostForLesson}
          onAddLesson={onAddLesson}
        />
      ) : (
        <EventsView
          embedded
          events={events}
          members={members}
          activeMember={activeMember}
          canManageEvents={canManageEvents}
          currentTimeMs={currentTimeMs}
          initialOpenComposer={initialOpenEventComposer}
          onConsumeOpenComposer={onConsumeOpenEventComposer}
          onAddEvent={onAddEvent}
          onToggleRsvp={onToggleRsvp}
          onDeleteEvent={onDeleteEvent}
          onOpenMemberInfo={onOpenMemberInfo}
        />
      )}
    </div>
  );
}
