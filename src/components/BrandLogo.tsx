interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-14 h-10',
  md: 'w-16 h-12',
  lg: 'w-20 h-14',
};

export function BrandLogo({ variant = 'light', size = 'md' }: BrandLogoProps) {
  const box = SIZE_CLASSES[size];

  if (variant === 'dark') {
    return (
      <span className="inline-flex items-center justify-center bg-white rounded-lg px-2 py-0.5 shrink-0">
        <span className={`${box} overflow-hidden inline-flex items-center justify-center`}>
          <img
            src="/assets/aistudio/1796744435243_ca1e2260.png"
            alt="BizEdge"
            className="w-full h-full object-cover object-center scale-[1.45]"
          />
        </span>
      </span>
    );
  }

  return (
    <span className={`${box} overflow-hidden inline-flex items-center justify-center shrink-0`}>
      <img
        src="/assets/aistudio/1796744435243_ca1e2260.png"
        alt="BizEdge"
        className="w-full h-full object-cover object-center scale-[1.45] mix-blend-multiply"
      />
    </span>
  );
}
