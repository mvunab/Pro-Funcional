import React from 'react';

interface LogoProps {
  className?: string;
  imgClassName?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Fondo detrás del logo: `light` = texto oscuro + chip oscuro para el isotipo. */
  onBackground?: 'dark' | 'light';
}

export function Logo({
  className = '',
  imgClassName = '',
  showText = true,
  size = 'md',
  onBackground = 'dark',
}: LogoProps) {
  const sizeMap = {
    sm: { img: 'h-8 w-auto', text: 'text-base', chip: 'p-1' },
    md: { img: 'h-10 w-auto', text: 'text-xl', chip: 'p-1.5' },
    lg: { img: 'h-14 w-auto', text: 'text-2xl', chip: 'p-2' },
    xl: { img: 'h-20 w-auto', text: 'text-3xl', chip: 'p-2' },
  };

  const currentSize = sizeMap[size];
  const onLight = onBackground === 'light';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-xl ${currentSize.chip} ${
          onLight ? 'bg-[#021826] shadow-md ring-1 ring-slate-200/80' : ''
        }`}
      >
        <img
          src="/Firefly.png"
          alt="Logo Oficial Pro-Funcional"
          className={`object-contain transition-transform hover:scale-105 ${currentSize.img} ${
            onLight ? 'brightness-110' : 'filter drop-shadow-md'
          } ${imgClassName}`}
        />
      </span>
      {showText && (
        <span
          className={`font-black tracking-tight ${currentSize.text} ${
            onLight ? 'text-[#021826]' : 'text-white'
          }`}
        >
          PRO<span className={onLight ? 'text-[#059669]' : 'text-[#00E676]'}>FUNCIONAL</span>
        </span>
      )}
    </div>
  );
}
