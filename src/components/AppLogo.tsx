interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  className?: string;
}

/**
 * Crisp geometric emblem engineered to render sharply at any screen size
 * on both light and dark surfaces without altering the existing app identity.
 */
export function AppLogo({ size = 'md', tone = 'light', className = '' }: AppLogoProps) {
  const dim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const bg = tone === 'dark' ? 'rgba(255,255,255,0.12)' : '#1F4E79';
  const accent = tone === 'dark' ? '#FFFFFF' : '#FFFFFF';
  const spark = '#D9C3A0';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl shrink-0 ${dim} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full">
        <rect width="36" height="36" rx="10" fill={bg} />
        <path
          d="M11 12.5C11 11.6716 11.6716 11 12.5 11H23.5C24.3284 11 25 11.6716 25 12.5V15.3C23.5088 15.3 22.3 16.5088 22.3 18C22.3 19.4912 23.5088 20.7 25 20.7V23.5C25 24.3284 24.3284 25 23.5 25H12.5C11.6716 25 11 24.3284 11 23.5V20.7C12.4912 20.7 13.7 19.4912 13.7 18C13.7 16.5088 12.4912 15.3 11 15.3V12.5Z"
          stroke={accent}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M18 14.2L19.05 16.95L21.8 18L19.05 19.05L18 21.8L16.95 19.05L14.2 18L16.95 16.95L18 14.2Z"
          fill={spark}
        />
      </svg>
    </span>
  );
}
