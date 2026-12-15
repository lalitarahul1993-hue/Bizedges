interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-11 h-9',
  md: 'w-12 h-10',
  lg: 'w-14 h-12',
};

export function BrandLogo({ variant = 'light', size = 'md' }: BrandLogoProps) {
  const box = SIZE_CLASSES[size];

  if (variant === 'dark') {
    return (
      <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap">
        <span className="inline-flex items-center justify-center bg-white rounded-lg px-1.5 py-0.5 shrink-0 shadow-sm">
          <span className={`${box} overflow-hidden inline-flex items-center justify-center`}>
            <img
              src="/assets/aistudio/1796744435243_ca1e2260.png"
              alt="Royal BizEdge"
              className="w-full h-full object-cover object-center scale-[1.45]"
            />
          </span>
        </span>
        <span className="font-display font-extrabold text-lg tracking-tight text-white">
          Royal <span className="text-sky-400">BizEdge</span>
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 shrink-0 whitespace-nowrap">
      <span className={`${box} overflow-hidden inline-flex items-center justify-center shrink-0`}>
        <img
          src="/assets/aistudio/1796744435243_ca1e2260.png"
          alt="Royal BizEdge"
          className="w-full h-full object-cover object-center scale-[1.45] mix-blend-multiply"
        />
      </span>
      <span className="font-display font-extrabold text-lg tracking-tight text-slate-900">
        Royal <span className="text-sky-600">BizEdge</span>
      </span>
    </span>
  );
}
