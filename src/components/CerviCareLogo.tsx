export const CERVICARE_LOGO_URL =
  '/assets/aistudio/37185030-55E1-47FB-8166-394903F10757_1f03f90e.png';

interface LogoProps {
  variant?: 'horizontal' | 'emblem' | 'light' | 'badge';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function CerviCareLogo({
  variant = 'horizontal',
  size = 'md',
  className = '',
}: LogoProps) {
  const isLight = variant === 'light';

  if (variant === 'badge') {
    const dim = size === 'sm' ? 'h-16 w-16' : size === 'md' ? 'h-28 w-28' : size === 'lg' ? 'h-48 w-48' : 'h-60 w-60';
    return (
      <span
        className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shadow-[0_18px_50px_rgba(0,0,0,0.28)] ring-2 ring-[#5EE3D8]/45 bg-[#082542] shrink-0 ${dim} ${className}`}
      >
        <img
          src={CERVICARE_LOGO_URL}
          alt="CerviCare – Visionary Care for Women's Health"
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      </span>
    );
  }

  const iconDim =
    size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : size === 'xl' ? 'h-20 w-20' : 'h-10 w-10';

  const emblem = (
    <span
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden bg-[#082542] shrink-0 ${iconDim} ${
        isLight
          ? 'ring-2 ring-[#5EE3D8]/45'
          : 'ring-1 ring-[#102C46]/15 shadow-[0_4px_12px_rgba(16,44,70,0.12)]'
      }`}
    >
      <img
        src={CERVICARE_LOGO_URL}
        alt="CerviCare logo"
        className="h-full w-full object-cover scale-[1.03]"
        referrerPolicy="no-referrer"
      />
    </span>
  );

  if (variant === 'emblem') {
    return <span className={`inline-flex items-center ${className}`}>{emblem}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {emblem}
      <span className="font-display text-[1.22rem] font-extrabold tracking-[-0.025em] leading-none">
        <span className={isLight ? 'text-white' : 'text-[#102C46]'}>Cervi</span>
        <span className="text-[#13A89E]">Care</span>
      </span>
    </span>
  );
}
