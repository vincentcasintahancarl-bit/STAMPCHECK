import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Ban,
  Check,
  Clock,
  Info,
  MessageSquarePlus,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { COURSE_STRANDS } from '../data/seedData';
import {
  AccountWarning,
  CourseStrand,
  DiscussionPost,
  FriendRequest,
  PostKind,
  SchoolMember,
  UserRole,
  WarningLevel,
} from '../types/school';
import {
  formatCourseFull,
  formatCourseShort,
  formatRelativeTime,
  getActiveWarningsForMember,
  getFriendRelation,
  getFriendsForMember,
  getIncomingFriendRequests,
  getMemberUsername,
  getOutgoingFriendRequests,
  getTeacherMonitoredClub,
  getWarningLevelDisplay,
  isApprovedFacultyTeacher,
  isMemberOnline,
  isTeacherAccountPendingApproval,
  isTeacherAccountRejected,
  matchesCourseFilter,
  resolveItemCourseShort,
} from '../utils/storage';
import { ClubBadge } from './ClubBadge';
import { MemberAvatar } from './MemberAvatar';
import { MemberRoleBadge } from './MemberRoleBadge';

interface PeopleViewProps {
  members: SchoolMember[];
  posts: DiscussionPost[];
  activeMember: SchoolMember;
  friendRequests: FriendRequest[];
  warnings?: AccountWarning[];
  isActiveUserDisabled?: boolean;
  isViewerTeacher?: boolean;
  isAppOwner?: boolean;
  currentTimeMs?: number;
  onSendFriendRequest: (receiverId: string, note?: string) => void;
  onAcceptFriendRequest: (requestId: string) => void;
  onDeclineFriendRequest: (requestId: string) => void;
  onCancelFriendRequest: (requestId: string) => void;
  onRemoveFriend: (friendMemberId: string) => void;
  onOpenMemberInfo: (memberId: string) => void;
  onOpenMonitor?: () => void;
  onToggleDisableMember?: (
    memberId: string,
    disable: boolean,
    reason?: string
  ) => void;
  onReviewTeacherApproval?: (
    memberId: string,
    approve: boolean,
    note?: string,
    grantMonitor?: boolean
  ) => void;
  onToggleTeacherMonitor?: (memberId: string, makeMonitor: boolean) => void;
}

type PeopleSectionTab = 'friends' | 'directory';
type FriendsSubFilter = 'all' | 'friends' | 'requests' | 'discover';
type DirectoryRoleFilter = 'all' | 'students' | 'teachers';

export function PeopleView({
  members,
  posts,
  activeMember,
  friendRequests,
  warnings = [],
  isActiveUserDisabled = false,
  isViewerTeacher = false,
  isAppOwner = false,
  currentTimeMs,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onCancelFriendRequest,
  onRemoveFriend,
  onOpenMemberInfo,
  onOpenMonitor,
  onToggleDisableMember,
  onReviewTeacherApproval,
  onToggleTeacherMonitor,
}: PeopleViewProps) {
  const [sectionTab, setSectionTab] = useState<PeopleSectionTab>('friends');
  const [friendsSubFilter, setFriendsSubFilter] =
    useState<FriendsSubFilter>('all');
  const [directoryRoleFilter, setDirectoryRoleFilter] =
    useState<DirectoryRoleFilter>('all');
  const [courseFilter, setCourseFilter] = useState<CourseStrand | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteDraftMemberId, setNoteDraftMemberId] = useState<string | null>(
    null
  );
  const [noteText, setNoteText] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const memberById = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  const friendIds = useMemo(
    () => getFriendsForMember(friendRequests, activeMember.id),
    [friendRequests, activeMember.id]
  );

  const incomingRequests = useMemo(
    () => getIncomingFriendRequests(friendRequests, activeMember.id),
    [friendRequests, activeMember.id]
  );

  const outgoingRequests = useMemo(
    () => getOutgoingFriendRequests(friendRequests, activeMember.id),
    [friendRequests, activeMember.id]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesMemberSearch = (member: SchoolMember, note?: string): boolean => {
    if (!matchesCourseFilter(member.courseOrTrack, courseFilter)) return false;
    if (!normalizedQuery) return true;
    const courseShort = resolveItemCourseShort(
      member.courseOrTrack,
      member.focusSubject
    );
    const courseFull = formatCourseFull(member.courseOrTrack);
    const haystack = [
      member.name,
      getMemberUsername(member.name, member.username),
      member.role,
      member.gradeOrDept,
      member.section || '',
      member.courseOrTrack || '',
      courseShort,
      courseFull,
      member.club || '',
      note || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  };

  const filteredIncoming = useMemo(
    () =>
      incomingRequests.filter((req) => {
        const sender = memberById.get(req.senderId);
        return sender ? matchesMemberSearch(sender, req.note) : false;
      }),
    [incomingRequests, memberById, normalizedQuery, courseFilter]
  );

  const filteredOutgoing = useMemo(
    () =>
      outgoingRequests.filter((req) => {
        const receiver = memberById.get(req.receiverId);
        return receiver ? matchesMemberSearch(receiver, req.note) : false;
      }),
    [outgoingRequests, memberById, normalizedQuery, courseFilter]
  );

  const friendMembers = useMemo(
    () =>
      friendIds
        .map((id) => {
          const member = memberById.get(id);
          if (!member) return null;
          const relation = getFriendRelation(
            friendRequests,
            activeMember.id,
            id
          );
          return { member, request: relation.request };
        })
        .filter(
          (
            item
          ): item is {
            member: SchoolMember;
            request: FriendRequest | undefined;
          } => item !== null && matchesMemberSearch(item.member)
        ),
    [
      friendIds,
      memberById,
      friendRequests,
      activeMember.id,
      normalizedQuery,
      courseFilter,
    ]
  );

  const discoverMembers = useMemo(
    () =>
      members.filter((m) => {
        if (m.id === activeMember.id) return false;
        const relation = getFriendRelation(
          friendRequests,
          activeMember.id,
          m.id
        );
        if (relation.status !== 'none') return false;
        return matchesMemberSearch(m);
      }),
    [members, activeMember.id, friendRequests, normalizedQuery, courseFilter]
  );

  const discoverTotalCount = useMemo(
    () =>
      members.filter((m) => {
        if (m.id === activeMember.id) return false;
        return (
          getFriendRelation(friendRequests, activeMember.id, m.id).status ===
          'none'
        );
      }).length,
    [members, activeMember.id, friendRequests]
  );

  const directoryRows = useMemo(() => {
    return members
      .filter((member) => {
        if (
          directoryRoleFilter === 'students' &&
          member.role === UserRole.TEACHER
        ) {
          return false;
        }
        if (
          directoryRoleFilter === 'teachers' &&
          member.role !== UserRole.TEACHER
        ) {
          return false;
        }
        return matchesMemberSearch(member);
      })
      .map((member) => {
        const questions = posts.filter(
          (p) => p.authorId === member.id && p.kind === PostKind.QUESTION
        ).length;
        const ideas = posts.filter(
          (p) => p.authorId === member.id && p.kind === PostKind.IDEA
        ).length;
        const replies = posts.reduce(
          (acc, p) =>
            acc + p.replies.filter((r) => r.authorId === member.id).length,
          0
        );
        const acceptedSolutions = posts.reduce(
          (acc, p) =>
            acc +
            p.replies.filter((r) => r.authorId === member.id && r.isAccepted)
              .length,
          0
        );
        const courseShort = resolveItemCourseShort(
          member.courseOrTrack,
          member.focusSubject
        );
        const courseFull = member.courseOrTrack
          ? formatCourseFull(member.courseOrTrack)
          : courseShort;
        const isTeacher = member.role === UserRole.TEACHER;
        const monitoredClub = isTeacher
          ? getTeacherMonitoredClub(member)
          : undefined;
        const memberWarnings = getActiveWarningsForMember(warnings, member.id);

        return {
          member,
          isTeacher,
          courseShort,
          courseFull,
          monitoredClub,
          questions,
          ideas,
          replies,
          acceptedSolutions,
          highestWarning: memberWarnings[0] || null,
          warningCount: memberWarnings.length,
        };
      });
  }, [members, posts, warnings, directoryRoleFilter, normalizedQuery, courseFilter]);

  const handleSendWithNote = (receiverId: string) => {
    if (isActiveUserDisabled) return;
    onSendFriendRequest(receiverId, noteText.trim() || undefined);
    setNoteDraftMemberId(null);
    setNoteText('');
  };

  const renderWarningIcon = (level: WarningLevel) => {
    if (level === WarningLevel.CRITICAL) {
      return <AlertOctagon className="w-3 h-3 shrink-0" aria-hidden="true" />;
    }
    if (level === WarningLevel.MID) {
      return <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />;
    }
    return <Info className="w-3 h-3 shrink-0" aria-hidden="true" />;
  };

  const totalPendingRequests = incomingRequests.length + outgoingRequests.length;
  const showIncomingSection =
    friendsSubFilter === 'all' || friendsSubFilter === 'requests';
  const showFriendsSection =
    friendsSubFilter === 'all' || friendsSubFilter === 'friends';
  const showOutgoingSection =
    friendsSubFilter === 'all' || friendsSubFilter === 'requests';
  const showDiscoverSection =
    friendsSubFilter === 'all' || friendsSubFilter === 'discover';

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Unified Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div>
          <p className="heritage-eyebrow text-[10px] sm:text-[11px] mb-0.5">Campus Community</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#F7F3EA] text-balance">
            People, Friends & Directory
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#574F45] dark:text-[#CEC5B6] max-w-2xl">
            Connect with study friends, review requests, and browse all students, peer tutors, and teachers in one organized space.
          </p>
        </div>

        {isViewerTeacher && onOpenMonitor && (
          <button
            type="button"
            onClick={onOpenMonitor}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)] border border-[var(--theme-accent-border)] hover:bg-[var(--theme-accent-soft-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Open Teacher Monitor</span>
          </button>
        )}
      </div>

      {/* Primary Combined Switcher & Search */}
      <div className="heritage-card border rounded-xl p-3 sm:p-4 space-y-2.5 sm:space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div
            role="tablist"
            aria-label="People view sections"
            className="grid grid-cols-2 gap-1 p-1 bg-[#EFE8D9] dark:bg-[#24201B] border border-[#E2D9C6] dark:border-[#3D362D] rounded-lg sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sectionTab === 'friends'}
              onClick={() => setSectionTab('friends')}
              className={`px-3 min-h-[34px] sm:min-h-0 sm:py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                sectionTab === 'friends'
                  ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] shadow-xs border border-[#E2D9C6] dark:border-[#3D362D]'
                  : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Friends ({friendIds.length})
                {incomingRequests.length > 0
                  ? ` · ${incomingRequests.length} new`
                  : ''}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={sectionTab === 'directory'}
              onClick={() => setSectionTab('directory')}
              className={`px-3 min-h-[34px] sm:min-h-0 sm:py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                sectionTab === 'directory'
                  ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] shadow-xs border border-[#E2D9C6] dark:border-[#3D362D]'
                  : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Directory ({members.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 lg:max-w-lg">
            <div className="relative flex-1 min-w-[160px]">
              <Search
                className="w-4 h-4 text-[#8C7F6D] dark:text-[#9C9385] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="people-search" className="sr-only">
                Search classmates and teachers
              </label>
              <input
                id="people-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, @username, course, club..."
                className="w-full pl-9 pr-3 h-9 text-xs text-[#1C1917] dark:text-[#F7F3EA] placeholder:text-[#786E62] dark:placeholder:text-[#9C9385] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)] focus:bg-[#FFFDF8] dark:focus:bg-[#1C1916]"
              />
            </div>

            <div className="shrink-0">
              <label htmlFor="people-course-filter" className="sr-only">
                Filter members by course
              </label>
              <select
                id="people-course-filter"
                value={courseFilter}
                onChange={(e) =>
                  setCourseFilter(e.target.value as CourseStrand | 'all')
                }
                className="px-2.5 h-9 text-xs font-medium text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
              >
                <option value="all">All Courses</option>
                {COURSE_STRANDS.map((strand) => (
                  <option key={strand.id} value={strand.id}>
                    {strand.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            {(searchQuery || courseFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCourseFilter('all');
                }}
                className="px-2.5 h-9 text-xs font-medium text-[#574F45] dark:text-[#CEC5B6] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-lg hover:text-[#1C1917] dark:hover:text-[#F7F3EA] whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Sub-filter Strip */}
        {sectionTab === 'friends' ? (
          <div className="flex items-center gap-1 p-1 bg-[#F5F0E6] dark:bg-[#1E1A16] border border-[#E2D9C6] dark:border-[#3D362D] rounded-lg overflow-x-auto no-scrollbar">
            {[
              { id: 'all' as FriendsSubFilter, label: 'Overview' },
              {
                id: 'friends' as FriendsSubFilter,
                label: `My Friends (${friendIds.length})`,
              },
              {
                id: 'requests' as FriendsSubFilter,
                label: `Requests (${totalPendingRequests})`,
              },
              {
                id: 'discover' as FriendsSubFilter,
                label: `Find Classmates (${discoverTotalCount})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFriendsSubFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  friendsSubFilter === tab.id
                    ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] shadow-xs border border-[#E2D9C6] dark:border-[#3D362D]'
                    : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#F5F0E6] dark:bg-[#1E1A16] border border-[#E2D9C6] dark:border-[#3D362D] rounded-lg overflow-x-auto no-scrollbar">
              {[
                { id: 'all' as DirectoryRoleFilter, label: 'All Members' },
                {
                  id: 'students' as DirectoryRoleFilter,
                  label: 'Students & Tutors',
                },
                { id: 'teachers' as DirectoryRoleFilter, label: 'Teachers' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDirectoryRoleFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    directoryRoleFilter === tab.id
                      ? 'bg-[#FFFDF8] dark:bg-[#161412] text-[var(--theme-accent-text)] shadow-xs border border-[#E2D9C6] dark:border-[#3D362D]'
                      : 'text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-xs font-mono tabular-nums text-[#6B6155] dark:text-[#B8AFA0]">
              Showing {directoryRows.length} of {members.length}
            </span>
          </div>
        )}
      </div>

      {/* SECTION 1: FRIENDS & REQUESTS */}
      {sectionTab === 'friends' && (
        <div className="space-y-6">
          {/* Incoming Friend Requests */}
          {showIncomingSection &&
            (filteredIncoming.length > 0 || friendsSubFilter === 'requests') && (
              <section
                aria-labelledby="incoming-requests-heading"
                className="space-y-3"
              >
                <h2
                  id="incoming-requests-heading"
                  className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F7F3EA]"
                >
                  Incoming Requests ({filteredIncoming.length})
                </h2>

                {filteredIncoming.length === 0 ? (
                  <div className="heritage-card border rounded-xl p-6 text-center">
                    <p className="text-sm text-[#574F45] dark:text-[#CEC5B6]">
                      No pending incoming friend requests right now.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredIncoming.map((req) => {
                      const sender = memberById.get(req.senderId);
                      if (!sender) return null;
                      const courseLabel = resolveItemCourseShort(
                        sender.courseOrTrack,
                        sender.focusSubject
                      );

                      return (
                        <article
                          key={req.id}
                          className="heritage-card border border-[var(--theme-accent-border)] rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenMemberInfo(sender.id)}
                                  className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)]"
                                >
                                  <MemberAvatar
                                    name={sender.name}
                                    src={sender.avatarUrl}
                                    size="md"
                                    isOnline={isMemberOnline(
                                      sender,
                                      currentTimeMs
                                    )}
                                  />
                                </button>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onOpenMemberInfo(sender.id)}
                                      className="font-display font-semibold text-lg text-[#1C1917] dark:text-[#F7F3EA] hover:text-[var(--theme-accent-text)] transition-colors text-left truncate"
                                    >
                                      {sender.name}
                                    </button>
                                    <MemberRoleBadge
                                      role={sender.role}
                                      isOwner={sender.isOwner}
                                      isMonitor={sender.isMonitor}
                                      size="xs"
                                    />
                                  </div>
                                  <p className="text-xs text-[#6B6155] dark:text-[#B8AFA0] truncate">
                                    <span className="font-mono text-[var(--theme-accent-text)]">
                                      @
                                      {getMemberUsername(
                                        sender.name,
                                        sender.username
                                      )}
                                    </span>{' '}
                                    <span aria-hidden="true">·</span>{' '}
                                    {sender.gradeOrDept}
                                  </p>
                                </div>
                              </div>

                              <span className="text-xs font-mono text-[#6B6155] dark:text-[#B8AFA0] whitespace-nowrap shrink-0">
                                {formatRelativeTime(req.createdAt)}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#574F45] dark:text-[#CEC5B6]">
                              <span>{courseLabel}</span>
                              {sender.section && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{sender.section}</span>
                                </>
                              )}
                              {sender.club && (
                                <ClubBadge club={sender.club} size="xs" />
                              )}
                            </div>

                            {req.note && (
                              <p className="text-xs text-[#3B342D] dark:text-[#E2DACB] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#E2D9C6] dark:border-[#3D362D] rounded-lg px-3 py-2 italic">
                                “{req.note}”
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 pt-3 border-t border-[#ECE5D5] dark:border-[#342E26]">
                            <button
                              type="button"
                              onClick={() => onAcceptFriendRequest(req.id)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] text-xs font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-lg transition-colors whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Accept</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeclineFriendRequest(req.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] bg-[#FFFDF8] dark:bg-[#1C1916] border border-[#D8CEBA] dark:border-[#52483C] hover:bg-[#FAF3F1] dark:hover:bg-[#2D1414] hover:text-[#7C1D1D] dark:hover:text-[#FCA5A5] rounded-lg transition-colors whitespace-nowrap shrink-0"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Decline</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

          {/* Study Friends */}
          {showFriendsSection && (
            <section
              aria-labelledby="friends-list-heading"
              className="space-y-3"
            >
              <h2
                id="friends-list-heading"
                className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F7F3EA]"
              >
                Your Study Friends ({friendMembers.length})
              </h2>

              {friendMembers.length === 0 ? (
                <div className="heritage-card border rounded-xl p-7 text-center space-y-2">
                  <Users
                    className="w-6 h-6 text-[#8C6D3B] dark:text-[#D4B475] mx-auto"
                    aria-hidden="true"
                  />
                  <p className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                    {searchQuery
                      ? 'No friends match your search'
                      : 'No connected study friends yet'}
                  </p>
                  <p className="text-xs text-[#574F45] dark:text-[#CEC5B6] max-w-md mx-auto">
                    {searchQuery
                      ? 'Clear your search or browse Find Classmates below.'
                      : 'Send a friend request to any classmate below to study together.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {friendMembers.map(({ member, request }) => {
                    const courseLabel = resolveItemCourseShort(
                      member.courseOrTrack,
                      member.focusSubject
                    );
                    const isConfirmingRemove = confirmRemoveId === member.id;

                    return (
                      <article
                        key={member.id}
                        className="heritage-card border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => onOpenMemberInfo(member.id)}
                                className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)]"
                              >
                                <MemberAvatar
                                  name={member.name}
                                  src={member.avatarUrl}
                                  size="md"
                                  isOnline={isMemberOnline(
                                    member,
                                    currentTimeMs
                                  )}
                                />
                              </button>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onOpenMemberInfo(member.id)}
                                    className="font-display font-semibold text-lg text-[#1C1917] dark:text-[#F7F3EA] hover:text-[var(--theme-accent-text)] transition-colors text-left truncate"
                                  >
                                    {member.name}
                                  </button>
                                  <MemberRoleBadge
                                    role={member.role}
                                    isOwner={member.isOwner}
                                    isMonitor={member.isMonitor}
                                    size="xs"
                                  />
                                </div>
                                <p className="text-xs text-[#6B6155] dark:text-[#B8AFA0] truncate">
                                  <span className="font-mono text-[var(--theme-accent-text)]">
                                    @
                                    {getMemberUsername(
                                      member.name,
                                      member.username
                                    )}
                                  </span>{' '}
                                  <span aria-hidden="true">·</span>{' '}
                                  {member.gradeOrDept}
                                </p>
                              </div>
                            </div>

                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4E2E] dark:text-[#86EFAC] whitespace-nowrap shrink-0">
                              <UserCheck
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Friends</span>
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#574F45] dark:text-[#CEC5B6]">
                            <span>{courseLabel}</span>
                            {member.club && (
                              <ClubBadge club={member.club} size="xs" />
                            )}
                            {request?.respondedAt && (
                              <span className="text-[11px] text-[#6B6155] dark:text-[#B8AFA0]">
                                · Connected {formatRelativeTime(request.respondedAt)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#ECE5D5] dark:border-[#342E26]">
                          <button
                            type="button"
                            onClick={() => onOpenMemberInfo(member.id)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[36px] text-xs font-medium text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)] border border-[var(--theme-accent-border)] hover:bg-[var(--theme-accent-soft-hover)] rounded-lg transition-colors whitespace-nowrap"
                          >
                            <span>View Profile</span>
                          </button>

                          {isConfirmingRemove ? (
                            <div className="flex items-center gap-2 text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  onRemoveFriend(member.id);
                                  setConfirmRemoveId(null);
                                }}
                                className="px-2.5 py-1.5 font-semibold text-[#7C1D1D] dark:text-[#FCA5A5] bg-[#FAF3F1] dark:bg-[#2D1414] border border-[#E5C9C5] dark:border-[#7F3232] rounded-md whitespace-nowrap"
                              >
                                Confirm Unfriend
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveId(null)}
                                className="px-2 py-1.5 text-[#6B6155] dark:text-[#B8AFA0]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveId(member.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 min-h-[36px] text-xs font-medium text-[#6B6155] dark:text-[#B8AFA0] hover:text-[#7C1D1D] dark:hover:text-[#FCA5A5] transition-colors whitespace-nowrap"
                            >
                              <UserMinus
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Unfriend</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Outgoing Pending */}
          {showOutgoingSection && filteredOutgoing.length > 0 && (
            <section
              aria-labelledby="sent-requests-heading"
              className="space-y-3"
            >
              <h2
                id="sent-requests-heading"
                className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F7F3EA]"
              >
                Sent Requests ({filteredOutgoing.length})
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredOutgoing.map((req) => {
                  const receiver = memberById.get(req.receiverId);
                  if (!receiver) return null;

                  return (
                    <article
                      key={req.id}
                      className="heritage-card border rounded-xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <MemberAvatar
                            name={receiver.name}
                            src={receiver.avatarUrl}
                            size="md"
                            isOnline={isMemberOnline(receiver, currentTimeMs)}
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenMemberInfo(receiver.id)}
                                className="font-display font-semibold text-base text-[#1C1917] dark:text-[#F7F3EA] hover:text-[var(--theme-accent-text)] transition-colors text-left truncate"
                              >
                                {receiver.name}
                              </button>
                              <MemberRoleBadge
                                role={receiver.role}
                                isOwner={receiver.isOwner}
                                isMonitor={receiver.isMonitor}
                                size="xs"
                              />
                            </div>
                            <p className="text-xs text-[#6B6155] dark:text-[#B8AFA0] truncate">
                              @{getMemberUsername(receiver.name, receiver.username)} ·{' '}
                              {receiver.gradeOrDept}
                              {receiver.courseOrTrack
                                ? ` · ${formatCourseShort(receiver.courseOrTrack)}`
                                : ''}
                            </p>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#7A5615] dark:text-[#FCD34D] whitespace-nowrap shrink-0">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pending</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#ECE5D5] dark:border-[#342E26]">
                        <span className="text-[11px] text-[#6B6155] dark:text-[#B8AFA0]">
                          Sent {formatRelativeTime(req.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onCancelFriendRequest(req.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] bg-[#FFFDF8] dark:bg-[#1C1916] border border-[#D8CEBA] dark:border-[#52483C] hover:text-[#7C1D1D] dark:hover:text-[#FCA5A5] rounded-lg transition-colors whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Find Classmates */}
          {showDiscoverSection && (
            <section
              aria-labelledby="discover-classmates-heading"
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="discover-classmates-heading"
                  className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F7F3EA]"
                >
                  Find Classmates & Teachers ({discoverMembers.length})
                </h2>
              </div>

              {discoverMembers.length === 0 ? (
                <div className="heritage-card border rounded-xl p-6 text-center">
                  <p className="text-sm text-[#574F45] dark:text-[#CEC5B6]">
                    {searchQuery
                      ? 'No classmates match your search.'
                      : 'You are already connected or have pending requests with everyone.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {discoverMembers.map((member) => {
                    const courseLabel = resolveItemCourseShort(
                      member.courseOrTrack,
                      member.focusSubject
                    );
                    const isWritingNote = noteDraftMemberId === member.id;

                    return (
                      <article
                        key={member.id}
                        className="heritage-card border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3.5"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => onOpenMemberInfo(member.id)}
                                className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)]"
                              >
                                <MemberAvatar
                                  name={member.name}
                                  src={member.avatarUrl}
                                  size="md"
                                  isOnline={isMemberOnline(
                                    member,
                                    currentTimeMs
                                  )}
                                />
                              </button>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onOpenMemberInfo(member.id)}
                                    className="font-display font-semibold text-lg text-[#1C1917] dark:text-[#F7F3EA] hover:text-[var(--theme-accent-text)] transition-colors text-left truncate"
                                  >
                                    {member.name}
                                  </button>
                                  <MemberRoleBadge
                                    role={member.role}
                                    isOwner={member.isOwner}
                                    isMonitor={member.isMonitor}
                                    size="xs"
                                  />
                                </div>
                                <p className="text-xs text-[#6B6155] dark:text-[#B8AFA0] truncate">
                                  <span className="font-mono text-[var(--theme-accent-text)]">
                                    @
                                    {getMemberUsername(
                                      member.name,
                                      member.username
                                    )}
                                  </span>{' '}
                                  <span aria-hidden="true">·</span>{' '}
                                  {member.gradeOrDept}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#574F45] dark:text-[#CEC5B6]">
                            <span>{courseLabel}</span>
                            {member.club && (
                              <ClubBadge club={member.club} size="xs" />
                            )}
                          </div>
                        </div>

                        {isWritingNote ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleSendWithNote(member.id);
                            }}
                            className="pt-3 border-t border-[#ECE5D5] dark:border-[#342E26] space-y-2"
                          >
                            <input
                              type="text"
                              maxLength={140}
                              value={noteText}
                              onChange={(e) => setNoteText(e.target.value)}
                              placeholder={`Say hello to ${member.name}...`}
                              aria-label="Optional greeting note"
                              className="w-full px-3 py-2 text-xs text-[#1C1917] dark:text-[#F7F3EA] placeholder:text-[#786E62] dark:placeholder:text-[#9C9385] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setNoteDraftMemberId(null);
                                  setNoteText('');
                                }}
                                className="px-3 py-1.5 text-xs font-medium text-[#574F45] dark:text-[#CEC5B6]"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={isActiveUserDisabled}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                              >
                                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Send Request</span>
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#ECE5D5] dark:border-[#342E26]">
                            <button
                              type="button"
                              disabled={isActiveUserDisabled}
                              onClick={() => onSendFriendRequest(member.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[36px] text-xs font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                            >
                              <UserPlus
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Add Friend</span>
                            </button>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isActiveUserDisabled}
                                onClick={() => {
                                  setNoteDraftMemberId(member.id);
                                  setNoteText('');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 min-h-[36px] text-xs font-medium text-[#574F45] dark:text-[#CEC5B6] hover:text-[var(--theme-accent-text)] transition-colors whitespace-nowrap"
                              >
                                <MessageSquarePlus
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>Note</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenMemberInfo(member.id)}
                                className="px-2.5 min-h-[36px] text-xs font-medium text-[var(--theme-accent-text)] hover:underline whitespace-nowrap"
                              >
                                Profile
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* SECTION 2: CLASS DIRECTORY */}
      {sectionTab === 'directory' && (
        <div className="space-y-4">
          {directoryRows.length === 0 ? (
            <div className="heritage-card border rounded-xl p-8 text-center">
              <p className="text-sm text-[#574F45] dark:text-[#CEC5B6]">
                No school members match this search or filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {directoryRows.map(
                ({
                  member,
                  isTeacher,
                  courseShort,
                  courseFull,
                  monitoredClub,
                  questions,
                  ideas,
                  replies,
                  acceptedSolutions,
                  highestWarning,
                  warningCount,
                }) => {
                  const isCurrent = member.id === activeMember.id;
                  const friendRelation = getFriendRelation(
                    friendRequests,
                    activeMember.id,
                    member.id
                  );
                  const showWarningBadge =
                    (isViewerTeacher || isCurrent) && highestWarning !== null;
                  const warningDisplay = highestWarning
                    ? getWarningLevelDisplay(highestWarning.level)
                    : null;
                  const displayClub = isTeacher ? monitoredClub : member.club;

                  return (
                    <article
                      key={member.id}
                      className="heritage-card border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3.5"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenMemberInfo(member.id)}
                              className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-text)]"
                            >
                              <MemberAvatar
                                name={member.name}
                                src={member.avatarUrl}
                                size="md"
                                isOnline={isMemberOnline(member, currentTimeMs)}
                              />
                            </button>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onOpenMemberInfo(member.id)}
                                  className="font-display font-semibold text-lg text-[#1C1917] dark:text-[#F7F3EA] hover:text-[var(--theme-accent-text)] transition-colors text-left truncate"
                                >
                                  {member.name}
                                </button>
                                <MemberRoleBadge
                                  role={member.role}
                                  isOwner={
                                    member.isOwner || (isCurrent && isAppOwner)
                                  }
                                  isMonitor={member.isMonitor}
                                  size="xs"
                                />
                              </div>
                              <p className="text-xs text-[#6B6155] dark:text-[#B8AFA0] truncate mt-0.5">
                                <span className="font-mono text-[var(--theme-accent-text)]">
                                  @{getMemberUsername(member.name, member.username)}
                                </span>{' '}
                                <span aria-hidden="true">·</span>{' '}
                                {member.gradeOrDept}
                                {member.section ? ` · ${member.section}` : ''}
                              </p>
                            </div>
                          </div>

                          {isCurrent && (
                            <span className="text-[11px] font-semibold text-[var(--theme-accent-text)] shrink-0">
                              You
                            </span>
                          )}
                        </div>

                        {(displayClub ||
                          member.isDisabled ||
                          isTeacherAccountPendingApproval(member) ||
                          isTeacherAccountRejected(member) ||
                          showWarningBadge) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {displayClub && (
                              <ClubBadge club={displayClub} size="xs" />
                            )}
                            {isTeacherAccountPendingApproval(member) && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border text-[#7C4A03] dark:text-[#FCD34D] bg-[#FEF7E8] dark:bg-[#2B2110] border-[#E5C98B] dark:border-[#78571D]">
                                <Clock className="w-3 h-3" aria-hidden="true" />
                                <span>Pending Approval</span>
                              </span>
                            )}
                            {isTeacherAccountRejected(member) && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border text-[#7C1D1D] dark:text-[#FCA5A5] bg-[#FAF3F1] dark:bg-[#2D1414] border-[#E5C9C5] dark:border-[#7F3232]">
                                <X className="w-3 h-3" aria-hidden="true" />
                                <span>Declined</span>
                              </span>
                            )}
                            {member.isDisabled && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border text-[#7C1D1D] dark:text-[#FCA5A5] bg-[#FAF3F1] dark:bg-[#2D1414] border-[#E5C9C5] dark:border-[#7F3232]">
                                <Ban className="w-3 h-3" aria-hidden="true" />
                                <span>Disabled</span>
                              </span>
                            )}
                            {showWarningBadge &&
                              highestWarning &&
                              warningDisplay && (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border ${warningDisplay.badgeClass}`}
                                >
                                  {renderWarningIcon(highestWarning.level)}
                                  <span>
                                    {warningDisplay.label}
                                    {warningCount > 1
                                      ? ` (${warningCount})`
                                      : ''}
                                  </span>
                                </span>
                              )}
                          </div>
                        )}

                        <p className="text-xs text-[#574F45] dark:text-[#CEC5B6]">
                          {courseFull || courseShort}
                        </p>

                        <div className="grid grid-cols-4 gap-2 py-2 border-y border-[#ECE5D5] dark:border-[#342E26] text-center text-xs">
                          <div>
                            <div className="font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA]">
                              {questions}
                            </div>
                            <div className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0]">
                              Questions
                            </div>
                          </div>
                          <div>
                            <div className="font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA]">
                              {ideas}
                            </div>
                            <div className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0]">
                              Ideas
                            </div>
                          </div>
                          <div>
                            <div className="font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F7F3EA]">
                              {replies}
                            </div>
                            <div className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0]">
                              Replies
                            </div>
                          </div>
                          <div>
                            <div className="font-mono font-semibold tabular-nums text-[var(--theme-accent-text)]">
                              {acceptedSolutions}
                            </div>
                            <div className="text-[10px] text-[#6B6155] dark:text-[#B8AFA0]">
                              Solved
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenMemberInfo(member.id)}
                          className="flex-1 min-h-[36px] px-3 text-xs font-medium text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)] border border-[var(--theme-accent-border)] hover:bg-[var(--theme-accent-soft-hover)] rounded-lg transition-colors whitespace-nowrap"
                        >
                          View Profile
                        </button>

                        {!isCurrent && friendRelation.status === 'none' && (
                          <button
                            type="button"
                            disabled={isActiveUserDisabled}
                            onClick={() => onSendFriendRequest(member.id)}
                            className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <UserPlus
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Add Friend</span>
                          </button>
                        )}

                        {!isCurrent &&
                          friendRelation.status === 'outgoing_pending' &&
                          friendRelation.request && (
                            <button
                              type="button"
                              onClick={() =>
                                onCancelFriendRequest(
                                  friendRelation.request!.id
                                )
                              }
                              className="inline-flex items-center gap-1 px-3 min-h-[36px] text-xs font-medium text-[#7A5615] dark:text-[#FCD34D] bg-[#FBF8EC] dark:bg-[#2D2614] border border-[#E8D8A8] dark:border-[#6B5723] rounded-lg whitespace-nowrap"
                            >
                              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Requested</span>
                            </button>
                          )}

                        {!isCurrent &&
                          friendRelation.status === 'incoming_pending' &&
                          friendRelation.request && (
                            <button
                              type="button"
                              onClick={() =>
                                onAcceptFriendRequest(
                                  friendRelation.request!.id
                                )
                              }
                              className="inline-flex items-center gap-1 px-3 min-h-[36px] text-xs font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] rounded-lg whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Accept Friend</span>
                            </button>
                          )}

                        {!isCurrent && friendRelation.status === 'friends' && (
                          <span className="inline-flex items-center gap-1 px-2.5 min-h-[36px] text-xs font-semibold text-[#1F4E2E] dark:text-[#86EFAC] bg-[#EFF7F1] dark:bg-[#13291B] border border-[#B8D7C0] dark:border-[#2F6842] rounded-lg whitespace-nowrap">
                            <UserCheck
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Friends</span>
                          </span>
                        )}

                        {isAppOwner &&
                          !isCurrent &&
                          (isTeacherAccountPendingApproval(member) ||
                            isTeacherAccountRejected(member)) &&
                          onReviewTeacherApproval && (
                            <div className="w-full flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onReviewTeacherApproval(
                                    member.id,
                                    true,
                                    undefined,
                                    false
                                  )
                                }
                                className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 px-2.5 text-xs font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] rounded-lg"
                              >
                                <Check className="w-3 h-3" aria-hidden="true" />
                                <span>Approve Teacher</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onReviewTeacherApproval(
                                    member.id,
                                    true,
                                    undefined,
                                    true
                                  )
                                }
                                className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 px-2.5 text-xs font-semibold text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)] border border-[var(--theme-accent-border)] rounded-lg"
                              >
                                <ShieldCheck
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                                <span>+ Monitor</span>
                              </button>
                            </div>
                          )}

                        {isAppOwner &&
                          !isCurrent &&
                          isTeacher &&
                          isApprovedFacultyTeacher(member) &&
                          onToggleTeacherMonitor && (
                            <button
                              type="button"
                              onClick={() =>
                                onToggleTeacherMonitor(
                                  member.id,
                                  !member.isMonitor
                                )
                              }
                              className={`w-full min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 text-xs font-semibold rounded-lg border ${
                                member.isMonitor
                                  ? 'text-[#7C4A03] dark:text-[#FCD34D] bg-[#FEF7E8] dark:bg-[#2B2110] border-[#E5C98B] dark:border-[#78571D]'
                                  : 'text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)] border-[var(--theme-accent-border)]'
                              }`}
                            >
                              <ShieldCheck
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {member.isMonitor
                                  ? 'Remove Monitor'
                                  : 'Make Monitor'}
                              </span>
                            </button>
                          )}

                        {isViewerTeacher &&
                          !isCurrent &&
                          (isAppOwner || (!isTeacher && !member.isMonitor)) &&
                          onToggleDisableMember && (
                            <button
                              type="button"
                              onClick={() =>
                                onToggleDisableMember(
                                  member.id,
                                  !member.isDisabled
                                )
                              }
                              className={`w-full min-h-[34px] px-3 text-xs font-semibold rounded-lg border ${
                                member.isDisabled
                                  ? 'text-[#1F4E2E] dark:text-[#86EFAC] bg-[#EFF7F1] dark:bg-[#13291B] border-[#B8D7C0] dark:border-[#2F6842]'
                                  : 'text-[#7C1D1D] dark:text-[#FCA5A5] bg-[#FAF3F1] dark:bg-[#2D1414] border-[#E5C9C5] dark:border-[#7F3232]'
                              }`}
                            >
                              {member.isDisabled
                                ? 'Turn Account On'
                                : 'Disable Account'}
                            </button>
                          )}
                      </div>
                    </article>
                  );
                }
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
