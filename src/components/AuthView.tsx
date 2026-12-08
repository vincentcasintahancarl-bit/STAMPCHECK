import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Camera,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  COURSE_TRACK_OPTIONS,
  GRADE_LEVEL_OPTIONS,
  SCHOLAR_AVATAR_PRESETS,
  SCHOOL_CLUBS,
} from '../data/seedData';
import {
  BackgroundArtId,
  GradeLevel,
  SchoolMember,
  SubjectId,
  TeacherApprovalStatus,
  UserRole,
} from '../types/school';
import { resizeAvatarFileToDataUrl } from '../utils/image';
import {
  courseToLegacySubjectId,
  formatCourseFull,
  getTeacherMonitoredClub,
  normalizeUsername,
} from '../utils/storage';
import { BackgroundDoodleLayer } from './BackgroundDoodleLayer';
import { ClubBadge } from './ClubBadge';
import { MemberAvatar } from './MemberAvatar';

interface AuthViewProps {
  firebaseUser: {
    uid: string;
    email: string;
    displayName: string;
    photoURL?: string;
  } | null;
  ownMember?: SchoolMember | null;
  initialRole?: UserRole;
  isSigningIn?: boolean;
  authError?: string | null;
  backgroundArt?: BackgroundArtId;
  onGoogleSignIn: () => Promise<string | null>;
  onCompleteOnboarding: (payload: {
    name: string;
    username: string;
    avatarUrl?: string;
    role: UserRole;
    gradeOrDept: string;
    section: string;
    courseOrTrack: string;
    club?: string;
    monitoredClub?: string;
    focusSubject?: SubjectId;
    enrolledSubjects?: SubjectId[];
    taughtSubjects?: SubjectId[];
  }) => Promise<{ error?: string; pendingApproval?: boolean }>;
  onSignOut: () => void;
  onBackToWelcome?: () => void;
}

export function AuthView({
  firebaseUser,
  ownMember = null,
  initialRole = UserRole.STUDENT,
  isSigningIn = false,
  authError = null,
  backgroundArt = 'stars',
  onGoogleSignIn,
  onCompleteOnboarding,
  onSignOut,
  onBackToWelcome,
}: AuthViewProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(firebaseUser?.displayName || '');
  const [username, setUsername] = useState(
    firebaseUser?.displayName
      ? normalizeUsername(firebaseUser.displayName)
      : ''
  );
  const [avatarUrl, setAvatarUrl] = useState(firebaseUser?.photoURL || '');
  const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [gradeOrDept, setGradeOrDept] = useState<string>(
    initialRole === UserRole.TEACHER ? 'Science Faculty' : GradeLevel.GRADE_12
  );
  const [section, setSection] = useState(
    initialRole === UserRole.TEACHER ? 'Faculty Advisory' : ''
  );
  const [courseOrTrack, setCourseOrTrack] = useState<string>(
    COURSE_TRACK_OPTIONS[0]
  );
  const [clubSelection, setClubSelection] = useState<string>('');
  const [customClubName, setCustomClubName] = useState<string>('');

  const [errorMsg, setErrorMsg] = useState<string | null>(authError);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setErrorMsg(authError);
  }, [authError]);

  useEffect(() => {
    if (firebaseUser) {
      setName((prev) => prev || firebaseUser.displayName || '');
      setUsername((prev) =>
        prev ||
        (firebaseUser.displayName
          ? normalizeUsername(firebaseUser.displayName)
          : '')
      );
      setAvatarUrl((prev) => prev || firebaseUser.photoURL || '');
    }
  }, [firebaseUser]);

  useEffect(() => {
    setRole(initialRole);
    if (initialRole === UserRole.TEACHER) {
      setGradeOrDept((prev) =>
        !prev || GRADE_LEVEL_OPTIONS.includes(prev as GradeLevel)
          ? 'Science Faculty'
          : prev
      );
      setSection((prev) => prev || 'Faculty Advisory');
    } else {
      setGradeOrDept((prev) =>
        GRADE_LEVEL_OPTIONS.includes(prev as GradeLevel)
          ? prev
          : GradeLevel.GRADE_12
      );
    }
  }, [initialRole]);

  const handleAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setIsProcessingAvatar(true);
    try {
      const dataUrl = await resizeAvatarFileToDataUrl(file, 256);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not read the selected portrait.'
      );
    } finally {
      setIsProcessingAvatar(false);
    }
  };

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setErrorMsg(null);
    if (nextRole === UserRole.TEACHER) {
      if (
        !gradeOrDept ||
        GRADE_LEVEL_OPTIONS.includes(gradeOrDept as GradeLevel)
      ) {
        setGradeOrDept('Science Faculty');
      }
      if (!section) {
        setSection('Faculty Advisory');
      }
    } else if (!GRADE_LEVEL_OPTIONS.includes(gradeOrDept as GradeLevel)) {
      setGradeOrDept(GradeLevel.GRADE_12);
    }
  };

  const handleGoToStepTwo = () => {
    setErrorMsg(null);
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    const cleanedUsername = normalizeUsername(username || trimmedName);
    if (cleanedUsername.length < 2) {
      setErrorMsg('Username must be at least 2 letters or numbers.');
      return;
    }
    setUsername(cleanedUsername);
    setStep(2);
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setStep(1);
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }

    const cleanedUsername = normalizeUsername(username || trimmedName);
    if (cleanedUsername.length < 2) {
      setStep(1);
      setErrorMsg('Username must be at least 2 letters or numbers.');
      return;
    }

    const resolvedCourse = courseOrTrack.trim() || COURSE_TRACK_OPTIONS[0];
    const legacySubject = courseToLegacySubjectId(resolvedCourse);
    const resolvedClub =
      clubSelection === '__custom__'
        ? customClubName.trim()
        : clubSelection.trim();

    setIsSubmitting(true);
    const result = await onCompleteOnboarding({
      name: trimmedName,
      username: cleanedUsername,
      avatarUrl: avatarUrl || undefined,
      role,
      gradeOrDept:
        gradeOrDept.trim() ||
        (role === UserRole.TEACHER ? 'Science Faculty' : GradeLevel.GRADE_12),
      section:
        section.trim() ||
        (role === UserRole.TEACHER ? 'Faculty Advisory' : 'Section A'),
      courseOrTrack: resolvedCourse,
      club: resolvedClub || undefined,
      monitoredClub:
        role === UserRole.TEACHER ? resolvedClub || undefined : undefined,
      focusSubject: legacySubject,
      enrolledSubjects: [legacySubject],
      taughtSubjects: role === UserRole.TEACHER ? [legacySubject] : undefined,
    });
    setIsSubmitting(false);

    if (result.error) {
      setErrorMsg(result.error);
    }
  };

  const isPendingTeacher =
    ownMember?.role === UserRole.TEACHER &&
    ownMember.teacherApprovalStatus === TeacherApprovalStatus.PENDING;
  const isRejectedTeacher =
    ownMember?.role === UserRole.TEACHER &&
    ownMember.teacherApprovalStatus === TeacherApprovalStatus.REJECTED;

  return (
    <div className="relative min-h-dvh flex flex-col bg-[var(--theme-canvas)] text-[#1C1917] dark:text-[#F7F3EA]">
      <BackgroundDoodleLayer backgroundArt={backgroundArt} />

      <header className="sticky top-0 z-30 bg-[#FFFDF8]/92 dark:bg-[#12100E]/92 backdrop-blur-md border-b border-[#E2D9C6] dark:border-[#3D362D]">
        <div className="max-w-[960px] mx-auto px-3.5 sm:px-6 lg:px-8 h-12 sm:h-15 md:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            {onBackToWelcome ? (
              <button
                type="button"
                onClick={onBackToWelcome}
                className="font-display text-lg sm:text-[24px] font-bold tracking-[0.01em] text-[#1C1917] dark:text-[#F7F3EA] hover:text-[var(--theme-accent-text)] transition-colors whitespace-nowrap truncate"
              >
                Stamp Check
              </button>
            ) : (
              <span className="font-display text-lg sm:text-[24px] font-bold tracking-[0.01em] text-[#1C1917] dark:text-[#F7F3EA] whitespace-nowrap truncate">
                Stamp Check
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[740px] mx-auto px-3.5 sm:px-6 py-4 sm:py-10 space-y-3.5 sm:space-y-5">
        {onBackToWelcome && !firebaseUser && (
          <button
            type="button"
            onClick={onBackToWelcome}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#574F45] dark:text-[#CEC5B6] hover:text-[#1C1917] dark:hover:text-[#F7F3EA] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Welcome</span>
          </button>
        )}

        <section className="heritage-card border rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-7 border-b border-[#E2D9C6] dark:border-[#3D362D]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <p className="heritage-eyebrow text-[10px] sm:text-[11px]">
                {isPendingTeacher || isRejectedTeacher
                  ? 'Faculty Approval'
                  : firebaseUser
                    ? `Create Your Account · Step ${step} of 2`
                    : 'Sign In'}
              </p>

              {firebaseUser && !isPendingTeacher && !isRejectedTeacher && (
                <div className="flex items-center gap-1.5" aria-label="Account setup progress">
                  <span
                    className={`h-1.5 w-8 rounded-full transition-colors ${
                      step >= 1
                        ? 'bg-[var(--theme-accent)]'
                        : 'bg-[#E2D9C6] dark:bg-[#3D362D]'
                    }`}
                  />
                  <span
                    className={`h-1.5 w-8 rounded-full transition-colors ${
                      step === 2
                        ? 'bg-[var(--theme-accent)]'
                        : 'bg-[#E2D9C6] dark:bg-[#3D362D]'
                    }`}
                  />
                </div>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#1C1917] dark:text-[#F7F3EA] text-balance">
              {isPendingTeacher
                ? 'Waiting for Faculty Approval'
                : isRejectedTeacher
                  ? 'Teacher Application Declined'
                  : firebaseUser
                    ? step === 1
                      ? 'Tell us who you are'
                      : 'Pick your course & look'
                    : 'Welcome back to Stamp Check'}
            </h1>

            <p className="mt-1.5 text-xs sm:text-sm text-[#574F45] dark:text-[#CEC5B6] leading-relaxed max-w-xl">
              {isPendingTeacher
                ? 'The App Owner is reviewing your teacher account. This page unlocks automatically once approved.'
                : isRejectedTeacher
                  ? 'Your teacher application was declined by the App Owner.'
                  : firebaseUser
                    ? step === 1
                      ? 'Choose your role, enter your name, and pick a simple @username for classmates.'
                      : 'Choose your course, optional club badge, and portrait so classmates recognize you.'
                    : 'Sign in quickly with Google to open your lessons, class questions, and study tools.'}
            </p>
          </div>

          <div className="p-4 sm:p-7">
            {(errorMsg || authError) && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-2.5 text-xs font-medium text-[#7C1D1D] dark:text-[#FCA5A5] bg-[#FAF3F1] dark:bg-[#2D1414] border border-[#E5C9C5] dark:border-[#7F3232] rounded-xl break-words"
              >
                {errorMsg || authError}
              </div>
            )}

            {!firebaseUser ? (
              <div className="space-y-4">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={async () => {
                    setErrorMsg(null);
                    const err = await onGoogleSignIn();
                    if (err) setErrorMsg(err);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 min-h-[48px] text-sm font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] disabled:opacity-60 rounded-xl transition-colors"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isSigningIn ? 'Signing in...' : 'Continue with Google'}
                  </span>
                </button>
                <p className="text-xs text-center text-[#6B6155] dark:text-[#B8AFA0]">
                  First-time users will complete a quick 2-step school profile right after signing in.
                </p>
              </div>
            ) : (isPendingTeacher || isRejectedTeacher) && ownMember ? (
              <div className="space-y-5">
                <div
                  className={`p-4 sm:p-5 rounded-xl border space-y-2 ${
                    isRejectedTeacher
                      ? 'border-[#E5C9C5] dark:border-[#7F3232] bg-[#FAF3F1] dark:bg-[#2D1414]'
                      : 'border-[#E5C98B] dark:border-[#78571D] bg-[#FEF7E8] dark:bg-[#2B2110]'
                  }`}
                >
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    {isRejectedTeacher ? (
                      <Ban className="w-4 h-4 text-[#7C1D1D] dark:text-[#FCA5A5]" aria-hidden="true" />
                    ) : (
                      <Clock className="w-4 h-4 text-[#7C4A03] dark:text-[#FCD34D]" aria-hidden="true" />
                    )}
                    <span>
                      {isRejectedTeacher ? 'Declined' : 'Pending Approval'} · {ownMember.name}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#443D34] dark:text-[#E0D8CA] leading-relaxed">
                    {isRejectedTeacher
                      ? ownMember.teacherApprovalNote ||
                        'Contact vincentcasintahancarl@gmail.com for assistance.'
                      : 'New teacher accounts require approval from vincentcasintahancarl@gmail.com before accessing faculty tools.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-[#E2D9C6] dark:border-[#3D362D] bg-[#F5F0E6] dark:bg-[#221E1A] space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#6B6155] dark:text-[#B8AFA0]">Email</span>
                    <span className="font-mono text-[#1C1917] dark:text-[#F7F3EA] break-all">
                      {firebaseUser.email}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#6B6155] dark:text-[#B8AFA0]">Department</span>
                    <span className="font-medium text-[#1C1917] dark:text-[#F7F3EA]">
                      {ownMember.gradeOrDept}
                    </span>
                  </div>
                  {ownMember.courseOrTrack && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#6B6155] dark:text-[#B8AFA0]">
                        Course
                      </span>
                      <span className="font-medium text-[#1C1917] dark:text-[#F7F3EA] text-right">
                        {formatCourseFull(ownMember.courseOrTrack)}
                      </span>
                    </div>
                  )}
                  {getTeacherMonitoredClub(ownMember) && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#6B6155] dark:text-[#B8AFA0]">Club</span>
                      <ClubBadge
                        club={getTeacherMonitoredClub(ownMember)}
                        size="xs"
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#443D34] dark:text-[#E0D8CA] bg-[#FFFDF8] dark:bg-[#1C1916] border border-[#D8CEBA] dark:border-[#52483C] hover:bg-[#F5F0E6] dark:hover:bg-[#26211C] rounded-lg transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleOnboardingSubmit} className="space-y-5">
                {/* Compact Verified Google Row */}
                <div className="px-3.5 py-2.5 rounded-xl border border-[#E2D9C6] dark:border-[#3D362D] bg-[#F5F0E6] dark:bg-[#221E1A] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-medium text-[#1C1917] dark:text-[#F7F3EA] truncate">
                    {firebaseUser.email}
                  </span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="font-medium text-[var(--theme-accent-text)] hover:underline whitespace-nowrap"
                  >
                    Switch account
                  </button>
                </div>

                {step === 1 ? (
                  <div className="space-y-5">
                    {/* Role Selector */}
                    <div>
                      <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA] mb-2">
                        I am joining as a:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {(
                          [
                            {
                              value: UserRole.STUDENT,
                              title: 'Student',
                              desc: 'Ask questions & share notes',
                            },
                            {
                              value: UserRole.STUDY_LEAD,
                              title: 'Peer Tutor',
                              desc: 'Help peers & mark solutions',
                            },
                            {
                              value: UserRole.TEACHER,
                              title: 'Teacher',
                              desc: 'Requires owner approval',
                            },
                          ] as const
                        ).map((opt) => {
                          const selected = role === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handleRoleChange(opt.value)}
                              className={`p-3 rounded-xl border text-left transition-colors ${
                                selected
                                  ? 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent-border)] ring-1 ring-[var(--theme-accent-text)]'
                                  : 'bg-[#FFFDF8] dark:bg-[#1C1916] border-[#DDD4C0] dark:border-[#4A4137] hover:border-[#C5B99F] dark:hover:border-[#635648]'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                {opt.value === UserRole.TEACHER && (
                                  <ShieldCheck
                                    className="w-3.5 h-3.5 text-[var(--theme-accent-text)] shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                                  {opt.title}
                                </p>
                              </div>
                              <p className="text-[11px] text-[#574F45] dark:text-[#CEC5B6] mt-0.5">
                                {opt.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Name & Username */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="reg-name"
                          className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] mb-1.5"
                        >
                          Full Name
                        </label>
                        <input
                          id="reg-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Sophia Reyes"
                          className="w-full px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F7F3EA] placeholder:text-[#786E62] dark:placeholder:text-[#9C9385] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-username"
                          className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] mb-1.5"
                        >
                          Username
                        </label>
                        <div className="relative">
                          <span
                            aria-hidden="true"
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-[#786E62] dark:text-[#9C9385]"
                          >
                            @
                          </span>
                          <input
                            id="reg-username"
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="sophia.reyes"
                            className="w-full pl-8 pr-3.5 py-2.5 text-sm font-mono text-[#1C1917] dark:text-[#F7F3EA] placeholder:text-[#786E62] dark:placeholder:text-[#9C9385] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Grade & Section */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="reg-grade"
                          className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] mb-1.5"
                        >
                          {role === UserRole.TEACHER
                            ? 'Department'
                            : 'Grade Level'}
                        </label>
                        {role === UserRole.TEACHER ? (
                          <input
                            id="reg-grade"
                            type="text"
                            required
                            value={gradeOrDept}
                            onChange={(e) => setGradeOrDept(e.target.value)}
                            placeholder="e.g. Science Faculty"
                            className="w-full px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
                          />
                        ) : (
                          <select
                            id="reg-grade"
                            value={gradeOrDept}
                            onChange={(e) => setGradeOrDept(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
                          >
                            {GRADE_LEVEL_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="reg-section"
                          className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] mb-1.5"
                        >
                          {role === UserRole.TEACHER
                            ? 'Office / Room (Optional)'
                            : 'Section (Optional)'}
                        </label>
                        <input
                          id="reg-section"
                          type="text"
                          value={section}
                          onChange={(e) => setSection(e.target.value)}
                          placeholder={
                            role === UserRole.TEACHER
                              ? 'e.g. Room 302'
                              : 'e.g. Section 12-Curie'
                          }
                          className="w-full px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F7F3EA] placeholder:text-[#786E62] dark:placeholder:text-[#9C9385] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
                        />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#ECE5D5] dark:border-[#342E26] flex justify-end">
                      <button
                        type="button"
                        onClick={handleGoToStepTwo}
                        className="inline-flex items-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-xl transition-colors"
                      >
                        <span>Next: Course &amp; Look</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Compact Profile Photo Picker */}
                    <div className="p-4 rounded-xl bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#E2D9C6] dark:border-[#3D362D] flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <MemberAvatar
                            name={name.trim() || 'New Scholar'}
                            src={avatarUrl || undefined}
                            size="lg"
                          />
                          <button
                            type="button"
                            onClick={() => avatarInputRef.current?.click()}
                            aria-label="Upload profile photo"
                            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[var(--theme-accent)] text-[#FFFDF8] border-2 border-[#FFFDF8] dark:border-[#161412] flex items-center justify-center"
                          >
                            <Camera className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                            Profile Photo (Optional)
                          </p>
                          <p className="text-[11px] text-[#6B6155] dark:text-[#B8AFA0]">
                            Pick a portrait or upload an appropriate school photo.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {SCHOLAR_AVATAR_PRESETS.map((preset) => {
                          const isPicked = avatarUrl === preset.url;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => setAvatarUrl(preset.url)}
                              title={preset.label}
                              aria-label={`Use ${preset.label} portrait`}
                              className={`rounded-lg p-0.5 border transition-colors ${
                                isPicked
                                  ? 'border-[var(--theme-accent-text)] ring-2 ring-[var(--theme-accent-text)]'
                                  : 'border-[#DDD4C0] dark:border-[#4A4137]'
                              }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.label}
                                className="w-7 h-7 rounded object-cover"
                              />
                            </button>
                          );
                        })}

                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="sr-only"
                        />
                        <button
                          type="button"
                          disabled={isProcessingAvatar}
                          onClick={() => avatarInputRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F7F3EA] bg-[#FFFDF8] dark:bg-[#1C1916] border border-[#D8CEBA] dark:border-[#52483C] rounded-lg transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isProcessingAvatar ? '...' : 'Upload'}</span>
                        </button>

                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl('')}
                            aria-label="Remove portrait"
                            className="p-1.5 text-[#7C1D1D] dark:text-[#FCA5A5] hover:opacity-75"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Course & Club */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="reg-track"
                          className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA] mb-1.5"
                        >
                          {role === UserRole.TEACHER
                            ? 'Assigned Course'
                            : 'Academic Course'}
                        </label>
                        <select
                          id="reg-track"
                          value={courseOrTrack}
                          onChange={(e) => setCourseOrTrack(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
                        >
                          {COURSE_TRACK_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label
                            htmlFor="reg-club"
                            className="block text-xs font-medium text-[#443D34] dark:text-[#E0D8CA]"
                          >
                            {role === UserRole.TEACHER
                              ? 'Club Monitored (Optional)'
                              : 'School Club (Optional)'}
                          </label>
                          {(clubSelection === '__custom__'
                            ? customClubName.trim()
                            : clubSelection.trim()) && (
                            <ClubBadge
                              club={
                                clubSelection === '__custom__'
                                  ? customClubName.trim()
                                  : clubSelection.trim()
                              }
                              size="xs"
                            />
                          )}
                        </div>
                        <select
                          id="reg-club"
                          value={clubSelection}
                          onChange={(e) => setClubSelection(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
                        >
                          <option value="">None yet</option>
                          {SCHOOL_CLUBS.map((club) => (
                            <option key={club.id} value={club.name}>
                              {club.name}
                            </option>
                          ))}
                          <option value="__custom__">Other club...</option>
                        </select>
                      </div>
                    </div>

                    {clubSelection === '__custom__' && (
                      <input
                        type="text"
                        value={customClubName}
                        onChange={(e) => setCustomClubName(e.target.value)}
                        placeholder="Enter your club name"
                        className="w-full px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F7F3EA] bg-[#F5F0E6] dark:bg-[#221E1A] border border-[#DDD4C0] dark:border-[#4A4137] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-text)]"
                      />
                    )}

                    <div className="pt-3 border-t border-[#ECE5D5] dark:border-[#342E26] flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-1.5 px-4 min-h-[42px] text-xs font-medium text-[#574F45] dark:text-[#CEC5B6] bg-[#FFFDF8] dark:bg-[#1C1916] border border-[#D8CEBA] dark:border-[#52483C] rounded-xl hover:bg-[#F5F0E6] dark:hover:bg-[#26211C] transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Back</span>
                      </button>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap"
                      >
                        <UserPlus className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {isSubmitting
                            ? 'Creating account...'
                            : role === UserRole.TEACHER
                              ? 'Submit Teacher Application'
                              : 'Finish & Enter Classroom'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <p className="text-[11px] text-[#6B6155] dark:text-[#B8AFA0] flex items-center gap-1.5">
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-[var(--theme-accent-text)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {role === UserRole.TEACHER
                        ? 'Teacher accounts wait briefly for owner approval.'
                        : 'You can change your course, photo, and theme anytime.'}
                    </span>
                  </p>
                )}
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
