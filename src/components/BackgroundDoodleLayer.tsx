import { BackgroundArtId } from '../types/school';

interface BackgroundDoodleLayerProps {
  backgroundArt?: BackgroundArtId;
}

export function BackgroundDoodleLayer({
  backgroundArt = 'stars',
}: BackgroundDoodleLayerProps) {
  if (backgroundArt === 'none') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none text-[var(--theme-accent-text)] opacity-[0.14] dark:opacity-[0.17] transition-opacity duration-200"
    >
      <svg
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        width="100%"
        height="100%"
      >
        <defs>
          {backgroundArt === 'stars' && (
            <pattern
              id="doodle-pattern-stars"
              width="220"
              height="220"
              patternUnits="userSpaceOnUse"
            >
              {/* Hand-drawn 5-point star */}
              <path
                d="M42 22 L47 36 L62 36 L50 45 L54 59 L42 50 L30 59 L34 45 L22 36 L37 36 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Crescent moon */}
              <path
                d="M158 34 C146 37 141 51 147 61 C153 71 167 74 176 66 C164 68 156 59 156 48 C156 42 157 38 158 34 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Four-point sparkle */}
              <path
                d="M108 76 Q110 88 122 90 Q110 92 108 104 Q106 92 94 90 Q106 88 108 76 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {/* Ringed doodle planet */}
              <circle
                cx="58"
                cy="152"
                r="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <ellipse
                cx="58"
                cy="152"
                rx="26"
                ry="7"
                transform="rotate(-22 58 152)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              {/* Constellation dots & dashed line */}
              <path
                d="M148 134 L172 152 L196 140"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="3 4"
                strokeLinecap="round"
              />
              <circle cx="148" cy="134" r="2.2" fill="currentColor" />
              <circle cx="172" cy="152" r="2.6" fill="currentColor" />
              <circle cx="196" cy="140" r="2" fill="currentColor" />
              {/* Tiny notebook sparkles */}
              <path
                d="M24 106 L24 114 M20 110 L28 110"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M188 188 L188 198 M183 193 L193 193"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <circle
                cx="116"
                cy="186"
                r="2.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              />
            </pattern>
          )}

          {backgroundArt === 'sea' && (
            <pattern
              id="doodle-pattern-sea"
              width="240"
              height="220"
              patternUnits="userSpaceOnUse"
            >
              {/* Scalloped doodle waves */}
              <path
                d="M14 48 Q28 36 42 48 T70 48 T98 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M126 168 Q140 156 154 168 T182 168 T210 168"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Sketchy sailboat */}
              <path
                d="M150 64 L196 64 L188 78 L158 78 Z M172 64 L172 30 L192 58 L172 58"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Coiled seashell */}
              <path
                d="M52 132 C42 132 36 140 38 148 C40 156 50 160 58 156 C66 152 68 140 60 134 C54 129 48 134 50 140 C51 144 56 144 56 140"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              {/* Little doodle fish */}
              <path
                d="M104 114 C114 104 130 104 140 114 C130 124 114 124 104 114 Z M140 114 L150 106 L150 122 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <circle cx="114" cy="113" r="1.5" fill="currentColor" />
              {/* Starfish */}
              <path
                d="M44 186 L49 175 L54 186 L65 187 L56 194 L59 205 L49 199 L39 205 L42 194 L33 187 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {/* Bubbles */}
              <circle
                cx="124"
                cy="42"
                r="4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <circle
                cx="134"
                cy="30"
                r="2.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <circle
                cx="208"
                cy="118"
                r="3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </pattern>
          )}

          {backgroundArt === 'nature' && (
            <pattern
              id="doodle-pattern-nature"
              width="230"
              height="220"
              patternUnits="userSpaceOnUse"
            >
              {/* Botanical leaf & stem */}
              <path
                d="M36 68 C36 42 54 28 70 28 C70 46 56 68 36 68 Z M36 68 L64 36"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Fluffy doodle cloud */}
              <path
                d="M138 56 H190 C197 56 200 47 194 42 C191 39 186 40 184 41 C182 31 171 26 161 31 C156 34 154 38 153 41 C146 39 138 44 138 51 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Wildflower daisy */}
              <circle
                cx="110"
                cy="114"
                r="4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <path
                d="M110 100 C114 100 114 108 110 109 C106 108 106 100 110 100 Z M110 119 C114 120 114 128 110 128 C106 128 106 120 110 119 Z M96 114 C96 110 104 110 105 114 C104 118 96 118 96 114 Z M115 114 C116 110 124 110 124 114 C124 118 116 118 115 114 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              {/* Sprout twig */}
              <path
                d="M52 192 L52 154 M52 172 C40 170 36 160 40 154 C46 154 52 162 52 172 Z M52 162 C64 160 68 150 64 144 C58 144 52 152 52 162 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Little butterfly */}
              <path
                d="M178 148 C166 136 158 146 168 156 C160 164 170 172 178 160 C186 172 196 164 188 156 C198 146 190 136 178 148 Z M178 144 L178 166"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Tiny grass tufts */}
              <path
                d="M132 196 L128 186 M136 196 L136 184 M140 196 L144 187"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </pattern>
          )}
        </defs>
        <rect
          width="100%"
          height="100%"
          fill={`url(#doodle-pattern-${backgroundArt})`}
        />
      </svg>
    </div>
  );
}
