import { useId, type FC } from 'react';

interface OpenSeatLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-8 w-8', px: 32, text: 'text-lg' },
  md: { box: 'h-10 w-10', px: 40, text: 'text-xl' },
  lg: { box: 'h-14 w-14', px: 56, text: 'text-2xl' },
} as const;

export const OpenSeatLogo: FC<OpenSeatLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const { box, px, text } = SIZE_MAP[size];
  const gradientId = useId();

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        role="img"
        aria-label="OpenSeat logo"
        width={px}
        height={px}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: px, height: px }}
        className={`${box} shrink-0`}
      >
        <defs>
          <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D96B43" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#D96B43" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Warm booth / café table curve */}
        <rect
          x="3"
          y="3"
          width="42"
          height="42"
          rx="14"
          fill="#FFFDF9"
          stroke="#E6DCCF"
          strokeWidth="1.5"
        />
        <path
          d="M11 31C11 26.5817 14.5817 23 19 23H29C33.4183 23 37 26.5817 37 31"
          stroke="#221F1D"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Filled companion seats */}
        <circle cx="15.5" cy="17.5" r="3.75" fill="#221F1D" />
        <circle cx="24" cy="15.5" r="3.75" fill="#5C5550" />
        {/* Glowing empty open seat */}
        <circle cx="32.5" cy="17.5" r="7.2" fill={`url(#${gradientId})`} />
        <circle
          cx="32.5"
          cy="17.5"
          r="4"
          fill="#FFFDF9"
          stroke="#D96B43"
          strokeWidth="2.4"
        />
      </svg>
      {showWordmark && (
        <span className={`font-bold tracking-tight text-charcoal ${text}`}>
          OpenSeat
        </span>
      )}
    </div>
  );
};
