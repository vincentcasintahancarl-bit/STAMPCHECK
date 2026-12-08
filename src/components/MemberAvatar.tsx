import { useEffect, useState } from 'react';

export type MemberAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type OnlineDotPlacement = 'bottom-right' | 'top-right';

interface MemberAvatarProps {
  name: string;
  src?: string;
  size?: MemberAvatarSize;
  isOnline?: boolean;
  onlineDotPlacement?: OnlineDotPlacement;
  className?: string;
}

const SIZE_CLASSES: Record<MemberAvatarSize, string> = {
  xs: 'w-6 h-6 text-[10px] rounded',
  sm: 'w-8 h-8 text-xs rounded-md',
  md: 'w-10 h-10 text-sm rounded-lg',
  lg: 'w-12 h-12 text-base rounded-lg',
  xl: 'w-20 h-20 sm:w-24 sm:h-24 text-2xl rounded-xl',
};

const ROUNDED_CLASSES: Record<MemberAvatarSize, string> = {
  xs: 'rounded',
  sm: 'rounded-md',
  md: 'rounded-lg',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
};

const ONLINE_DOT_SIZE_CLASSES: Record<MemberAvatarSize, string> = {
  xs: 'w-2 h-2 ring-[1.5px]',
  sm: 'w-2.5 h-2.5 ring-2',
  md: 'w-2.5 h-2.5 ring-2',
  lg: 'w-3 h-3 ring-2',
  xl: 'w-3.5 h-3.5 ring-2',
};

const ONLINE_DOT_PLACEMENT_CLASSES: Record<OnlineDotPlacement, string> = {
  'bottom-right': '-bottom-0.5 -right-0.5',
  'top-right': '-top-0.5 -right-0.5',
};

export function getMemberInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Ms\.|Mr\.|Mrs\.|Prof\.)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'SC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberAvatar({
  name,
  src,
  size = 'md',
  isOnline = false,
  onlineDotPlacement = 'bottom-right',
  className = '',
}: MemberAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const sizeClass = SIZE_CLASSES[size];
  const roundedClass = ROUNDED_CLASSES[size];
  const dotSizeClass = ONLINE_DOT_SIZE_CLASSES[size];
  const dotPlacementClass = ONLINE_DOT_PLACEMENT_CLASSES[onlineDotPlacement];
  const trimmedSrc = src?.trim();

  return (
    <span className={`relative inline-flex shrink-0 ${sizeClass} ${className}`}>
      {trimmedSrc && !imgFailed ? (
        <span
          className={`w-full h-full overflow-hidden border border-[#D8CEBA] dark:border-[#52483C] bg-[#F5F0E6] dark:bg-[#221E1A] ${roundedClass}`}
        >
          <img
            src={trimmedSrc}
            alt={`${name} profile portrait`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={`w-full h-full inline-flex items-center justify-center bg-[var(--theme-accent-soft)] border border-[var(--theme-accent-border)] text-[var(--theme-accent-text)] font-display font-bold select-none ${roundedClass}`}
        >
          {getMemberInitials(name)}
        </span>
      )}

      {isOnline && (
        <span
          title="Online"
          aria-label="Online"
          data-online-indicator="true"
          className={`pointer-events-none absolute rounded-full bg-[#16A34A] dark:bg-[#22C55E] ring-[#FFFDF8] dark:ring-[#161412] ${dotSizeClass} ${dotPlacementClass}`}
        />
      )}
    </span>
  );
}
