interface BrandWordmarkProps {
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Official typographic wordmark: ADWORDS moments
 * Clean geometric sans paired with an italic Cormorant Garamond baby-blue accent.
 */
export function BrandWordmark({ tone = 'dark', size = 'md' }: BrandWordmarkProps) {
  const primaryColor = tone === 'light' ? 'text-[#F5F2EC]' : 'text-[#2B2A28]';
  const secondaryColor = tone === 'light' ? 'text-[#B9D4EC]' : 'text-[#4A7497]';

  const sizeClasses = {
    sm: {
      primary: 'text-[14px] sm:text-[15px] tracking-[0.22em]',
      secondary: 'text-[19px]',
      gap: 'gap-2',
    },
    md: {
      primary: 'text-[15px] sm:text-[16px] tracking-[0.23em]',
      secondary: 'text-[21px] sm:text-[22px]',
      gap: 'gap-2',
    },
    lg: {
      primary: 'text-[22px] sm:text-[25px] tracking-[0.24em]',
      secondary: 'text-[28px] sm:text-[32px]',
      gap: 'gap-2.5',
    },
  }[size];

  return (
    <span className={`inline-flex items-baseline whitespace-nowrap shrink-0 leading-none ${sizeClasses.gap}`}>
      <span
        className={`brand-wordmark-primary font-sans font-semibold uppercase transition-colors duration-250 ${sizeClasses.primary} ${primaryColor}`}
      >
        ADWORDS
      </span>
      <span
        className={`brand-wordmark-secondary font-serif italic font-normal tracking-[0.02em] transition-colors duration-250 ${sizeClasses.secondary} ${secondaryColor}`}
      >
        moments
      </span>
    </span>
  );
}
