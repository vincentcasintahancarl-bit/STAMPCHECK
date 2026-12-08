import { useState } from 'react';
import { ArrowRight, BookOpen, Plus } from 'lucide-react';
import { COURSE_STRANDS } from '../data/seedData';
import {
  CourseStrand,
  DiscussionPost,
  LessonUnit,
  PostKind,
  SchoolMember,
  SubjectId,
} from '../types/school';
import {
  courseToLegacySubjectId,
  matchesCourseFilter,
  resolveCourseStrand,
  resolveItemCourseShort,
} from '../utils/storage';
import { ResilientImage } from './ResilientImage';

interface LessonsViewProps {
  lessons: LessonUnit[];
  posts: DiscussionPost[];
  activeMember: SchoolMember;
  embedded?: boolean;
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
}

export function LessonsView({
  lessons,
  posts,
  activeMember,
  embedded = false,
  onViewLessonFeed,
  onStartPostForLesson,
  onAddLesson,
}: LessonsViewProps) {
  const [filterCourse, setFilterCourse] = useState<CourseStrand | 'all'>('all');
  const [showAddLesson, setShowAddLesson] = useState(false);
  const [courseOrTrack, setCourseOrTrack] = useState<CourseStrand>(
    () => resolveCourseStrand(activeMember.courseOrTrack) || CourseStrand.STEM
  );
  const [unitNumber, setUnitNumber] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');

  const filteredLessons = lessons.filter((l) => {
    if (!matchesCourseFilter(l.courseOrTrack, filterCourse)) return false;
    return true;
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitNumber.trim() || !title.trim() || !summary.trim()) return;
    onAddLesson({
      subjectId: courseToLegacySubjectId(courseOrTrack),
      unitNumber: unitNumber.trim(),
      title: title.trim(),
      summary: summary.trim(),
      teacherName: activeMember.name,
      courseOrTrack,
    });
    setUnitNumber('');
    setTitle('');
    setSummary('');
    setShowAddLesson(false);
  };

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <p className="text-xs sm:text-sm text-[#574F45] dark:text-[#CEC5B6]">
            Browse active class units to join lesson discussions or share revision notes.
          </p>
          <button
            type="button"
            onClick={() => setShowAddLesson((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA] bg-[#FFFDF8] dark:bg-[#1C1916] border border-[#D8CEBA] dark:border-[#52483C] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C] rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus
              className="w-3.5 h-3.5 text-[var(--theme-accent-text)]"
              aria-hidden="true"
            />
            <span>{showAddLesson ? 'Close Form' : 'Add Lesson Unit'}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="heritage-eyebrow mb-1">Syllabus &amp; Curriculum</p>
            <h1 className="font-display text-3xl font-semibold text-[#1C1917] dark:text-[#F7F3EA] text-balance">
              Curriculum Lessons &amp; Syllabus Archive
            </h1>
            <p className="mt-1 text-sm text-[#574F45] dark:text-[#CEC5B6]">
              Browse active class units to ask targeted questions or contribute revision notes.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddLesson((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1C1917] dark:text-[#F7F3EA] bg-[#FFFDF8] dark:bg-[#1C1916] border border-[#D8CEBA] dark:border-[#52483C] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus
              className="w-4 h-4 text-[var(--theme-accent-text)]"
              aria-hidden="true"
            />
            <span>{showAddLesson ? 'Close Form' : 'Add Lesson Unit'}</span>
          </button>
        </div>
      )}

      {showAddLesson && (
        <form
          onSubmit={handleAddSubmit}
          className="heritage-card border rounded-xl sm:rounded-lg p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
            Add New Lesson Unit
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lesson-course"
                className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] mb-1"
              >
                Course
              </label>
              <select
                id="lesson-course"
                value={courseOrTrack}
                onChange={(e) => setCourseOrTrack(e.target.value as CourseStrand)}
                className="w-full px-3 py-2 text-sm text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)] focus:bg-[#FFFDF8] dark:focus:bg-[#1C1916]"
              >
                {COURSE_STRANDS.map((strand) => (
                  <option key={strand.id} value={strand.id}>
                    {strand.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="lesson-unit"
                className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] mb-1"
              >
                Unit Label
              </label>
              <input
                id="lesson-unit"
                type="text"
                required
                maxLength={24}
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
                placeholder="e.g. Unit 6.2"
                className="w-full px-3 py-2 text-sm text-[#1C1917] dark:text-[#F7F3EA] placeholder:text-[#786E62] dark:placeholder:text-[#9C9385] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)] focus:bg-[#FFFDF8] dark:focus:bg-[#1C1916]"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="lesson-title"
                className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] mb-1"
              >
                Lesson Title
              </label>
              <input
                id="lesson-title"
                type="text"
                required
                maxLength={90}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Integration by Substitution"
                className="w-full px-3 py-2 text-sm text-[#1C1917] dark:text-[#F7F3EA] placeholder:text-[#786E62] dark:placeholder:text-[#9C9385] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)] focus:bg-[#FFFDF8] dark:focus:bg-[#1C1916]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="lesson-summary"
              className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] mb-1"
            >
              Lesson Overview
            </label>
            <input
              id="lesson-summary"
              type="text"
              required
              maxLength={200}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Key learning goals, chapters, or lab focus for this unit..."
              className="w-full px-3 py-2 text-sm text-[#1C1917] dark:text-[#F7F3EA] placeholder:text-[#786E62] dark:placeholder:text-[#9C9385] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)] focus:bg-[#FFFDF8] dark:focus:bg-[#1C1916]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddLesson(false)}
              className="px-4 py-2 text-sm font-medium text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md transition-colors"
            >
              Save Lesson Unit
            </button>
          </div>
        </form>
      )}

      {/* Interactive Course Filter Strip */}
      <div className="flex items-center gap-1 p-0.5 sm:p-1 bg-[#EFE8D9] dark:bg-[#24201B] border border-[#E2D9C6] dark:border-[#3D362D] rounded-lg sm:rounded-md w-full sm:w-fit overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setFilterCourse('all')}
          className={`px-2.5 sm:px-3 min-h-[32px] sm:min-h-0 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-md sm:rounded transition-colors whitespace-nowrap shrink-0 ${
            filterCourse === 'all'
              ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] shadow-xs border border-[#E2D9C6] dark:border-[#3D362D]'
              : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
          }`}
        >
          All Courses
        </button>
        {COURSE_STRANDS.map((strand) => (
          <button
            key={strand.id}
            type="button"
            onClick={() => setFilterCourse(strand.id)}
            className={`px-2.5 sm:px-3 min-h-[32px] sm:min-h-0 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-md sm:rounded transition-colors whitespace-nowrap shrink-0 ${
              filterCourse === strand.id
                ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] shadow-xs border border-[#E2D9C6] dark:border-[#3D362D]'
                : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
            }`}
          >
            {strand.shortLabel}
          </button>
        ))}
      </div>

      {/* Lessons Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
        {filteredLessons.map((lesson) => {
          const courseLabel = resolveItemCourseShort(
            lesson.courseOrTrack,
            lesson.subjectId
          );
          const lessonPosts = posts.filter((p) => p.lessonId === lesson.id);
          const questionCount = lessonPosts.filter(
            (p) => p.kind === PostKind.QUESTION
          ).length;
          const ideaCount = lessonPosts.filter(
            (p) => p.kind === PostKind.IDEA
          ).length;

          return (
            <article
              key={lesson.id}
              className="heritage-card border rounded-xl sm:rounded-lg overflow-hidden flex flex-col justify-between"
            >
              <div>
                {lesson.diagramUrl && (
                  <div className="h-36 sm:h-44 border-b border-[#E2D9C6] dark:border-[#3D362D] bg-[#F5F0E6] dark:bg-[#221E1A] overflow-hidden">
                    <ResilientImage
                      src={lesson.diagramUrl}
                      alt={lesson.diagramCaption || lesson.title}
                      fallbackTitle={lesson.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="p-3.5 sm:p-5">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#6B6155] dark:text-[#B8AFA0] mb-1.5">
                    <span className="font-medium text-[var(--theme-accent-text)]">
                      {courseLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lesson.unitNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>Led by {lesson.teacherName}</span>
                  </div>

                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917] dark:text-[#F7F3EA] text-balance">
                    {lesson.title}
                  </h2>
                  <p className="mt-1.5 text-[13px] sm:text-sm text-[#574F45] dark:text-[#CEC5B6] leading-relaxed">
                    {lesson.summary}
                  </p>

                  <div className="mt-3 flex items-center gap-3 text-xs text-[#6B6155] dark:text-[#B8AFA0]">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen
                        className="w-3.5 h-3.5 text-[#8C6D3B] dark:text-[#D4B475]"
                        aria-hidden="true"
                      />
                      <span className="font-mono tabular-nums text-[#1C1917] dark:text-[#F7F3EA] font-medium">
                        {questionCount}
                      </span>{' '}
                      {questionCount === 1 ? 'question' : 'questions'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <span className="font-mono tabular-nums text-[#1C1917] dark:text-[#F7F3EA] font-medium">
                        {ideaCount}
                      </span>{' '}
                      {ideaCount === 1 ? 'study idea' : 'study ideas'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-3.5 sm:px-5 py-2.5 sm:py-3.5 border-t border-[#ECE5D5] dark:border-[#342E26] flex items-center justify-between gap-3 bg-[#F7F3EA] dark:bg-[#1A1714]">
                <button
                  type="button"
                  onClick={() => onStartPostForLesson(lesson, PostKind.QUESTION)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-accent-text)] hover:opacity-80 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New Post</span>
                </button>

                <button
                  type="button"
                  onClick={() => onViewLessonFeed(lesson)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA] hover:text-[var(--theme-accent-text)] transition-colors whitespace-nowrap"
                >
                  <span>View Discussion</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
