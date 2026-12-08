import {
  ArrowRight,
  BookOpen,
  CheckCheck,
  GraduationCap,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/seedData';
import { BackgroundArtId } from '../types/school';
import { BackgroundDoodleLayer } from './BackgroundDoodleLayer';
import { ResilientImage } from './ResilientImage';

interface WelcomeViewProps {
  isSigningIn?: boolean;
  authError?: string | null;
  backgroundArt?: BackgroundArtId;
  onContinueWithGoogle: (preferredRole?: 'student' | 'teacher') => void;
}

const QUICK_STEPS = [
  {
    number: '01',
    icon: BookOpen,
    title: 'Ask & Share Class Notes',
    description:
      'Post questions on any lesson or share helpful formulas and exam guides with your grade.',
  },
  {
    number: '02',
    icon: Mail,
    title: 'Get Stamped Replies',
    description:
      'Replies go straight to your Question Mail inbox with a dated Stamp Check when you read them.',
  },
  {
    number: '03',
    icon: GraduationCap,
    title: 'Study Together Easily',
    description:
      'Use built-in study timers, weekly goals, clubs, and teacher-guided discussions in one place.',
  },
];

export function WelcomeView({
  isSigningIn = false,
  authError = null,
  backgroundArt = 'stars',
  onContinueWithGoogle,
}: WelcomeViewProps) {
  return (
    <div className="relative min-h-dvh flex flex-col bg-[var(--theme-canvas)] text-[#1C1917] dark:text-[#F7F3EA]">
      <BackgroundDoodleLayer backgroundArt={backgroundArt} />

      <header className="sticky top-0 z-30 bg-[#FFFDF8]/92 dark:bg-[#12100E]/92 backdrop-blur-md border-b border-[#E2D9C6] dark:border-[#3D362D]">
        <div className="max-w-[1160px] mx-auto px-3.5 sm:px-6 lg:px-8 h-12 sm:h-15 md:h-16 flex items-center justify-between gap-4">
          <span className="font-display text-lg sm:text-[24px] font-bold tracking-[0.01em] text-[#1C1917] dark:text-[#F7F3EA] whitespace-nowrap truncate">
            Stamp Check
          </span>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1160px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-10 space-y-6 sm:space-y-10">
        {authError && (
          <div
            role="alert"
            className="px-3.5 py-2.5 text-xs font-medium text-[#7C1D1D] dark:text-[#FCA5A5] bg-[#FAF3F1] dark:bg-[#2D1414] border border-[#E5C9C5] dark:border-[#7F3232] rounded-xl"
          >
            {authError}
          </div>
        )}

        {/* Clean Hero Introduction */}
        <section className="heritage-card border rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-4 sm:p-8 lg:p-11 flex flex-col justify-between gap-4 sm:gap-6">
            <div className="space-y-3 sm:space-y-4">
              <p className="heritage-eyebrow text-[10px] sm:text-[11px]">
                Your School Study Space
              </p>

              <div className="space-y-1.5 sm:space-y-2">
                <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-semibold text-[#1C1917] dark:text-[#F7F3EA] leading-[1.1] text-balance">
                  Ask lesson questions, share study notes, and learn together.
                </h1>
                {/* Hand-drawn notebook squiggle accent */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 14"
                  className="w-32 sm:w-44 h-2.5 sm:h-3 text-[var(--theme-accent-text)] opacity-80"
                  fill="none"
                >
                  <path
                    d="M3 8 C35 2, 65 13, 102 6 C140 0, 178 12, 216 5"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <p className="text-[13px] sm:text-base text-[#574F45] dark:text-[#D6CEC0] leading-relaxed max-w-xl">
                Built for Grades 11–12 across STEM, ABM, HUMSS, GAS, ICT, and Tourism — and their teachers. Keep class discussions organized by course, stay on track with study tools, and personalize your workspace.
              </p>
            </div>

            <div className="space-y-3 sm:space-y-4">
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => onContinueWithGoogle('student')}
                  className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] sm:min-h-[46px] text-xs sm:text-sm font-semibold text-[#FFFDF8] bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] active:bg-[var(--theme-accent-active)] disabled:opacity-60 rounded-xl transition-colors sm:whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isSigningIn ? 'Connecting Google...' : 'Sign in with Google'}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => onContinueWithGoogle('teacher')}
                  className="inline-flex items-center justify-center gap-2 px-4 min-h-[40px] sm:min-h-[46px] text-xs sm:text-sm font-medium text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)] border border-[var(--theme-accent-border)] hover:bg-[var(--theme-accent-soft-hover)] disabled:opacity-60 rounded-xl transition-colors sm:whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Teacher Sign-Up</span>
                </button>
              </div>

              <p className="text-[11px] sm:text-xs text-[#6B6155] dark:text-[#B8AFA0] flex items-center gap-2 pt-2 border-t border-[#ECE5D5] dark:border-[#342E26]">
                <CheckCheck
                  className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0"
                  aria-hidden="true"
                />
                <span>Grades 11–12 · STEM, ABM, HUMSS, GAS, ICT, Tourism · Real-time sync</span>
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col border-t lg:border-t-0 lg:border-l border-[#E2D9C6] dark:border-[#3D362D] bg-[#F5F0E6] dark:bg-[#1E1A16]">
            <div className="flex-1 min-h-[160px] sm:min-h-[240px]">
              <ResilientImage
                src={HERO_BANNER_IMAGE}
                alt="Students studying together with open notebooks at a sunlit school library table"
                fallbackTitle="Stamp Check Reading Table"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="px-4 sm:px-5 py-3 border-t border-[#E2D9C6] dark:border-[#3D362D] bg-[#F7F3EA] dark:bg-[#1A1714]">
              <p className="font-display italic text-xs sm:text-sm text-[#443D34] dark:text-[#E0D8CA]">
                “Everything you need for class questions, study notes, and exam prep — clear and distraction-free.”
              </p>
            </div>
          </div>
        </section>

        {/* Simple 3-Step Overview */}
        <section aria-labelledby="app-purpose-heading" className="space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="heritage-eyebrow text-[10px] sm:text-[11px] mb-0.5">How It Works</p>
              <h2
                id="app-purpose-heading"
                className="font-display text-xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#F7F3EA]"
              >
                Simple tools built for students
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5">
            {QUICK_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <article
                  key={step.number}
                  className="heritage-card border rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#8C6D3B] dark:text-[#D4B475] tabular-nums">
                      {step.number}
                    </span>
                    <Icon
                      className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-[#1C1917] dark:text-[#F7F3EA]">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#574F45] dark:text-[#CEC5B6] leading-relaxed">
                    {step.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
