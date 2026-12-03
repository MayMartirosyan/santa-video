import { useId } from 'react';

/**
 * Основной логотип SantaVideo — та же снежинка, что и в фавиконе (app/icon.svg).
 * Меняете логотип — поменяйте и app/icon.svg, apple-icon и public/icons/*.
 */
export default function LogoMark({ size = 32, className = 'logo__mark' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`lg${id}`} cx="30%" cy="20%" r="90%">
          <stop offset="0" stopColor="#ff5a62" />
          <stop offset=".6" stopColor="#e0233a" />
          <stop offset="1" stopColor="#7a0f1d" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#lg${id})`} />
      <g stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M32 12v40M14.7 22l34.6 20M14.7 42l34.6-20" />
        <path
          d="M26 15l6 5 6-5M26 49l6-5 6 5M13 29l8-1-3-7M51 35l-8 1 3 7M13 35l8 1-3 7M51 29l-8-1 3-7"
          strokeWidth="3"
        />
      </g>
    </svg>
  );
}
