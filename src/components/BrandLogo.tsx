interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-9 h-9',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
};

const LOGO_SRC = '/assets/aistudio/IMG_20261215_153625_ece2d3a6.png';

export function BrandLogo({ variant = 'light', size = 'md' }: BrandLogoProps) {
  const box = SIZE_CLASSES[size];

  if (variant === 'dark') {
    return (
      <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap">
        <span
          className={`${box} rounded-lg bg-[#0B1325] border border-sky-400/30 overflow-hidden inline-flex items-center justify-center shrink-0 shadow-sm`}
        >
          <img
            src={LOGO_SRC}
            alt="Royal BizEdge"
            className="w-full h-full object-cover object-[50%_38%] scale-[1.85]"
          />
        </span>
        <span className="font-display font-extrabold text-lg tracking-tight text-white">
          Royal <span className="text-sky-400">BizEdge</span>
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap">
      <span
        className={`${box} rounded-lg bg-[#0B1325] border border-slate-800 overflow-hidden inline-flex items-center justify-center shrink-0 shadow-xs`}
      >
        <img
          src={LOGO_SRC}
          alt="Royal BizEdge"
          className="w-full h-full object-cover object-[50%_38%] scale-[1.85]"
        />
      </span>
      <span className="font-display font-extrabold text-lg tracking-tight text-slate-900">
        Royal <span className="text-sky-600">BizEdge</span>
      </span>
    </span>
  );
}
