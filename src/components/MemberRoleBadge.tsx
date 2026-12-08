import { BookOpen, GraduationCap, ShieldCheck, Sparkles } from 'lucide-react';
import { UserRole } from '../types/school';
import { OwnerBadge } from './OwnerBadge';

interface MemberRoleBadgeProps {
  role?: UserRole;
  isOwner?: boolean;
  isMonitor?: boolean;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export function MemberRoleBadge({
  role = UserRole.STUDENT,
  isOwner = false,
  isMonitor = false,
  size = 'xs',
  className = '',
}: MemberRoleBadgeProps) {
  // Rainbow badge is strictly reserved ONLY for the Owner
  if (isOwner) {
    return <OwnerBadge size={size} className={className} />;
  }

  const sizeClasses =
    size === 'md'
      ? 'px-2.5 py-1 text-xs gap-1.5 rounded-full'
      : size === 'xs'
        ? 'px-2 py-0.5 text-[10px] gap-1 rounded-full'
        : 'px-2.5 py-0.5 text-[11px] gap-1 rounded-full';

  const iconSize =
    size === 'md' ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0';

  // Teacher badge: Golden gradient with animated glitter sparkles
  if (role === UserRole.TEACHER) {
    const label = isMonitor ? 'Teacher · Monitor' : 'Teacher';
    return (
      <span
        title={label}
        aria-label={label}
        className={`teacher-gold-glitter-badge inline-flex items-center border font-bold whitespace-nowrap shrink-0 ${sizeClasses} ${className}`}
      >
        {isMonitor ? (
          <ShieldCheck className={iconSize} aria-hidden="true" />
        ) : (
          <GraduationCap className={iconSize} aria-hidden="true" />
        )}
        <span>{label}</span>
        <Sparkles
          className={`${
            size === 'md' ? 'w-3 h-3' : 'w-2.5 h-2.5'
          } teacher-glitter-spark shrink-0 text-[#713F12]`}
          aria-hidden="true"
        />
      </span>
    );
  }

  // Student & Peer Tutor badge: dynamically adopts the active theme ink color
  const isPeerTutor = role === UserRole.STUDY_LEAD;
  const label = isPeerTutor ? 'Peer Tutor' : 'Student';

  return (
    <span
      title={`${label} (Theme-colored badge)`}
      aria-label={label}
      style={{
        backgroundColor: 'var(--theme-accent-soft)',
        borderColor: 'var(--theme-accent-border)',
        color: 'var(--theme-accent-text)',
      }}
      className={`inline-flex items-center border font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${sizeClasses} ${className}`}
    >
      <BookOpen className={iconSize} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
