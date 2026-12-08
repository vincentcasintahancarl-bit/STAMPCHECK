import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Ban,
  Bookmark,
  CheckCircle2,
  Flag,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  MoreHorizontal,
  Trash2,
} from 'lucide-react';
import {
  DiscussionPost,
  LessonUnit,
  PostKind,
  SchoolMember,
} from '../types/school';
import {
  formatCourseShort,
  formatRelativeTime,
  isMemberOnline,
  resolveItemCourseShort,
} from '../utils/storage';
import { ClubBadge } from './ClubBadge';
import { MemberAvatar } from './MemberAvatar';
import { MemberRoleBadge } from './MemberRoleBadge';
import { ResilientImage } from './ResilientImage';

interface PostCardProps {
  post: DiscussionPost;
  author?: SchoolMember;
  lesson?: LessonUnit;
  activeMemberId: string;
  isBookmarked: boolean;
  isReportedByMe?: boolean;
  pendingReportCount?: number;
  isTeacherMonitor?: boolean;
  isActiveUserDisabled?: boolean;
  currentTimeMs?: number;
  onOpenThread: (postId: string) => void;
  onToggleUpvote: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onOpenAuthorInfo?: (memberId: string) => void;
  onReportPost?: (post: DiscussionPost) => void;
  onDeletePost?: (postId: string) => void;
}

export function PostCard({
  post,
  author,
  lesson,
  activeMemberId,
  isBookmarked,
  isReportedByMe = false,
  pendingReportCount = 0,
  isTeacherMonitor = false,
  isActiveUserDisabled = false,
  currentTimeMs,
  onOpenThread,
  onToggleUpvote,
  onToggleBookmark,
  onOpenAuthorInfo,
  onReportPost,
  onDeletePost,
}: PostCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMoreOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(event.target as Node)
      ) {
        setIsMoreOpen(false);
        setConfirmDelete(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMoreOpen(false);
        setConfirmDelete(false);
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
  }, [isMoreOpen]);

  const courseShort = resolveItemCourseShort(
    post.courseOrTrack || author?.courseOrTrack,
    post.subjectId
  );
  const hasUpvoted = post.upvoterIds.includes(activeMemberId);
  const hasAcceptedReply = post.replies.some((r) => r.isAccepted);

  return (
    <article className="heritage-card border rounded-xl sm:rounded-lg p-3.5 sm:p-5 transition-colors duration-150 hover:border-[#C9BC9F] dark:hover:border-[#52483C]">
      {/* Unboxed Zero-Pill Metadata Kicker */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-3 text-[11px] sm:text-xs text-[#6B6155] dark:text-[#B8AFA0] mb-2 sm:mb-2.5">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="font-semibold text-[var(--theme-accent-text)]">
            {courseShort}
          </span>
          {post.gradeLevel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{post.gradeLevel}</span>
            </>
          )}
          {lesson && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[180px] sm:max-w-none">
                {lesson.unitNumber}: {lesson.title}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{formatRelativeTime(post.createdAt)}</span>
        </div>

        {/* Semantic State with Explicit Icon + Text */}
        <div className="flex items-center gap-2.5 font-medium whitespace-nowrap shrink-0">
          {isTeacherMonitor && pendingReportCount > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#7C1D1D] dark:text-[#FCA5A5]">
              <Flag className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              <span>
                {pendingReportCount}{' '}
                {pendingReportCount === 1 ? 'Report' : 'Reports'}
              </span>
            </span>
          )}

          {post.kind === PostKind.IDEA ? (
            <span className="inline-flex items-center gap-1 text-[var(--theme-accent-text)]">
              <Lightbulb className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              <span>Study Idea</span>
            </span>
          ) : hasAcceptedReply ? (
            <span className="inline-flex items-center gap-1 text-[#1C1917] dark:text-[#F7F3EA]">
              <CheckCircle2
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[var(--theme-accent-text)]"
                aria-hidden="true"
              />
              <span>Resolved</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[var(--theme-accent-bright)]">
              <HelpCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              <span>Needs Answer</span>
            </span>
          )}
        </div>
      </div>

      {/* Headline & Body */}
      <button
        type="button"
        onClick={() => onOpenThread(post.id)}
        className="block w-full text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)] rounded"
      >
        <h3 className="font-display text-[18px] sm:text-[22px] font-semibold text-[#1C1917] dark:text-[#F7F3EA] group-hover:text-[var(--theme-accent-text)] transition-colors duration-150 leading-snug text-balance">
          {post.title}
        </h3>
        <p className="mt-1.5 text-[13px] sm:text-sm text-[#574F45] dark:text-[#CEC5B6] leading-relaxed line-clamp-3">
          {post.body}
        </p>
      </button>

      {/* Optional Formula / Concept Note */}
      {post.formulaNote && (
        <div className="mt-2.5 sm:mt-3.5 px-3 py-2 bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#E2D9C6] dark:border-[#3D362D] rounded-md font-mono text-[11px] sm:text-xs text-[#2E2924] dark:text-[#EAE3D5] overflow-x-auto">
          {post.formulaNote}
        </div>
      )}

      {/* Optional Lesson Diagram Thumbnail */}
      {post.imageUrl && (
        <button
          type="button"
          onClick={() => onOpenThread(post.id)}
          className="mt-2.5 sm:mt-3.5 block w-full overflow-hidden rounded-md border border-[#E2D9C6] dark:border-[#3D362D] bg-[#F5F0E6] dark:bg-[#221E1A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)]"
        >
          <ResilientImage
            src={post.imageUrl}
            alt={post.imageAlt || post.title}
            fallbackTitle={lesson?.title || post.title}
            className="w-full max-h-48 sm:max-h-64 object-cover"
          />
        </button>
      )}

      {/* Footer Metadata & Actions */}
      <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3.5 border-t border-[#ECE5D5] dark:border-[#342E26] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
        <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-1 text-[11px] sm:text-xs text-[#6B6155] dark:text-[#B8AFA0]">
          <MemberAvatar
            name={author?.name ?? 'Class Member'}
            src={author?.avatarUrl}
            size="xs"
            isOnline={isMemberOnline(author, currentTimeMs)}
          />
          {author && onOpenAuthorInfo ? (
            <button
              type="button"
              onClick={() => onOpenAuthorInfo(author.id)}
              className="font-medium text-[#1C1917] dark:text-[#F7F3EA] hover:text-[var(--theme-accent-text)] transition-colors py-0.5"
            >
              {author.name}
            </button>
          ) : (
            <span className="font-medium text-[#1C1917] dark:text-[#F7F3EA]">
              {author?.name ?? 'Class Member'}
            </span>
          )}
          <MemberRoleBadge
            role={author?.role}
            isOwner={author?.isOwner}
            isMonitor={author?.isMonitor}
            size="xs"
          />
          {author?.gradeOrDept && (
            <>
              <span aria-hidden="true">·</span>
              <span>{author.gradeOrDept}</span>
            </>
          )}
          {author?.courseOrTrack && (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatCourseShort(author.courseOrTrack)}</span>
            </>
          )}
          {author?.club && <ClubBadge club={author.club} size="xs" />}
          {author?.isDisabled && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#7C1D1D] dark:text-[#FCA5A5]">
                <Ban className="w-3 h-3" aria-hidden="true" />
                <span>Account Disabled</span>
              </span>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={isActiveUserDisabled}
            onClick={() => onToggleUpvote(post.id)}
            aria-pressed={hasUpvoted}
            className={`relative before:absolute before:-inset-1.5 before:content-[''] inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 text-[11px] sm:text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-45 disabled:pointer-events-none ${
              hasUpvoted
                ? 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent-border)] text-[var(--theme-accent-text)]'
                : 'bg-[#FFFDF8] dark:bg-[#1C1916] border-[#E2D9C6] dark:border-[#3D362D] text-[#443D34] dark:text-[#E0D8CA] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C]'
            }`}
          >
            <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              {post.upvoterIds.length}
            </span>
            <span>Helpful</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenThread(post.id)}
            className="relative before:absolute before:-inset-1.5 before:content-[''] inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 text-[11px] sm:text-xs font-medium rounded-md border border-[#E2D9C6] dark:border-[#3D362D] bg-[#FFFDF8] dark:bg-[#1C1916] text-[#443D34] dark:text-[#E0D8CA] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            <span className="font-mono tabular-nums">{post.replies.length}</span>
            <span>{post.replies.length === 1 ? 'Reply' : 'Replies'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleBookmark(post.id)}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Save for review'}
            aria-pressed={isBookmarked}
            className={`relative before:absolute before:-inset-1.5 before:content-[''] inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-md border transition-colors duration-150 shrink-0 ${
              isBookmarked
                ? 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent-border)] text-[var(--theme-accent-text)]'
                : 'bg-[#FFFDF8] dark:bg-[#1C1916] border-[#E2D9C6] dark:border-[#3D362D] text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C]'
            }`}
          >
            <Bookmark
              className="w-3 h-3 sm:w-3.5 sm:h-3.5"
              fill={isBookmarked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>

          {(onReportPost || (isTeacherMonitor && onDeletePost)) && (
            <div ref={moreMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsMoreOpen((v) => !v)}
                aria-label="More post actions"
                aria-haspopup="menu"
                aria-expanded={isMoreOpen}
                className={`relative before:absolute before:-inset-1.5 before:content-[''] inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-md border transition-colors duration-150 ${
                  isReportedByMe
                    ? 'bg-[#FAF3F1] dark:bg-[#3A1616] border-[#E5C9C5] dark:border-[#8C3737] text-[#7C1D1D] dark:text-[#FCA5A5]'
                    : 'bg-[#FFFDF8] dark:bg-[#1C1916] border-[#E2D9C6] dark:border-[#3D362D] text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#1C1917] dark:hover:text-[#F7F3EA] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C]'
                }`}
              >
                <MoreHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>

              {isMoreOpen && (
                <div
                  role="menu"
                  aria-label="Post options"
                  className="absolute right-0 bottom-full mb-1.5 w-44 rounded-lg border border-[#E2D9C6] dark:border-[#3D362D] bg-[#FFFDF8] dark:bg-[#161412] shadow-lg overflow-hidden z-20 divide-y divide-[#ECE5D5] dark:divide-[#342E26]"
                >
                  {onReportPost && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsMoreOpen(false);
                        onReportPost(post);
                      }}
                      className="w-full text-left px-3 py-2.5 flex items-center gap-2 text-xs font-medium text-[#7C1D1D] dark:text-[#FCA5A5] hover:bg-[#FAF3F1] dark:hover:bg-[#2A1414]"
                    >
                      <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{isReportedByMe ? 'Reported' : 'Report Post'}</span>
                    </button>
                  )}

                  {isTeacherMonitor &&
                    onDeletePost &&
                    (confirmDelete ? (
                      <div className="px-3 py-2 flex items-center justify-between gap-2 bg-[#FAF3F1] dark:bg-[#3A1616] text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onDeletePost(post.id);
                            setConfirmDelete(false);
                            setIsMoreOpen(false);
                          }}
                          className="font-semibold text-[#7C1D1D] dark:text-[#FCA5A5] hover:underline"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="text-[#574F45] dark:text-[#CEC5B6]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => setConfirmDelete(true)}
                        className="w-full text-left px-3 py-2.5 flex items-center gap-2 text-xs font-medium text-[#7C1D1D] dark:text-[#FCA5A5] hover:bg-[#FAF3F1] dark:hover:bg-[#2A1414]"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Delete Post</span>
                      </button>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
