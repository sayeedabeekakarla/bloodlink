interface BloodLinkLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export function BloodLinkLogo({ size = 'md', showWordmark = true, className = '' }: BloodLinkLogoProps) {
  const dim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-14 w-14' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-3xl' : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${dim} shrink-0`}
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="12" fill="#C62828" />
        <path
          d="M20 7.5C20 7.5 11.5 17.1 11.5 23.2C11.5 28.0 15.3 31.8 20 31.8C24.7 31.8 28.5 28.0 28.5 23.2C28.5 17.1 20 7.5 20 7.5Z"
          fill="white"
        />
        <path
          d="M17.2 22.8H22.8M20 20V25.6"
          stroke="#C62828"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight ${textSize} text-[#263238] dark:text-slate-100`}>
          BloodLink
        </span>
      )}
    </span>
  );
}
