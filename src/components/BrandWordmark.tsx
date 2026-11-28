interface BrandWordmarkProps {
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Official typographic wordmark: ADWORDS moments
 * Clean geometric sans paired with an italic Cormorant Garamond baby-blue accent.
 */
export function BrandWordmark({ tone = 'dark', size = 'md' }: BrandWordmarkProps) {
  const primaryColor = tone === 'light' ? 'text-[#FAF6EE]' : 'text-[#241610]';
  const secondaryColor = tone === 'light' ? 'text-[#75B6E2]' : 'text-[#3B85B8]';

  const sizeClasses = {
    sm: {
      primary: 'text-[13px] sm:text-[14px] tracking-[0.22em]',
      secondary: 'text-[17px]',
      gap: 'gap-2',
    },
    md: {
      primary: 'text-[14px] sm:text-[15px] tracking-[0.24em]',
      secondary: 'text-[19px] sm:text-[20px]',
      gap: 'gap-2',
    },
    lg: {
      primary: 'text-[20px] sm:text-[23px] tracking-[0.25em]',
      secondary: 'text-[26px] sm:text-[30px]',
      gap: 'gap-2.5',
    },
  }[size];

  return (
    <span className={`inline-flex items-baseline whitespace-nowrap shrink-0 leading-none ${sizeClasses.gap}`}>
      <span className={`font-sans font-semibold uppercase ${sizeClasses.primary} ${primaryColor}`}>
        ADWORDS
      </span>
      <span className={`font-serif italic font-normal tracking-[0.02em] ${sizeClasses.secondary} ${secondaryColor}`}>
        moments
      </span>
    </span>
  );
}
