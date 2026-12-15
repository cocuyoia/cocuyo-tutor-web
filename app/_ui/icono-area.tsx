import type { Area } from "@/lib/curriculo/areas";
import css from "./icono-area.module.css";

const PICTOGRAMAS = {
  matematicas: <>
    <path d="M5 9h9m-4.5-4.5v9M19 9h8M6 20l7 7m0-7-7 7M19 21h8m-8 5h8" />
  </>,
  lenguaje: <>
    <path d="M16 9c-4-3-8-3.5-12-2v17c4-1.5 8-1 12 2 4-3 8-3.5 12-2V7c-4-1.5-8-1-12 2Zm0 0v17" />
    <path d="M8 12c1.6-.2 3 .1 4.2.6M8 17c1.6-.2 3 .1 4.2.6M20 12.6c1.2-.5 2.6-.8 4.2-.6m-4.2 5.6c1.2-.5 2.6-.8 4.2-.6" />
  </>,
  ciencias_naturales: <>
    <path d="M16 26v-9M15.8 18C9 18 5.5 14.7 5 9c6.6-.3 10.4 2.7 10.8 9ZM16 16c.6-6.4 4.8-9.6 11-10-.2 6.8-4.1 10.8-11 10Z" />
    <path d="M10 26h12M10 13l5.6 4.5m5.3-6.3-4.7 5.3" />
  </>,
  ciencias_sociales: <>
    <circle cx="16" cy="16" r="11" />
    <ellipse cx="16" cy="16" rx="5" ry="11" />
    <path d="M5 16h22M8 9.5c2.4 1.2 5.1 1.8 8 1.8s5.6-.6 8-1.8m-16 13c2.4-1.2 5.1-1.8 8-1.8s5.6.6 8 1.8" />
  </>,
  ingles: <>
    <path d="M19 15h5a4 4 0 0 1 4 4v3a4 4 0 0 1-4 4h-1l-4 2v-2h-2a4 4 0 0 1-4-4v-1" />
    <path d="M8 5h10a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-5l-5 3v-3a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4Z" />
    <path d="m10 14 3-5 3 5m-5-1.5h4m4 6.8h5m-5 3h3" />
  </>,
  tecnologia: <>
    <rect x="8" y="8" width="16" height="16" rx="3" />
    <path d="M12 4v4m8-4v4m-8 16v4m8-4v4M4 12h4m-4 8h4m16-8h4m-4 8h4" />
    <path d="M15 12.5 12.5 16l2.5 3.5m2-7 2.5 3.5-2.5 3.5" />
  </>,
  competencias_ciudadanas: <>
    <circle cx="16" cy="9.5" r="3.1" />
    <circle cx="6.5" cy="13.7" r="2.5" />
    <circle cx="25.5" cy="13.7" r="2.5" />
    <path d="M10.5 26v-3.5a5.5 5.5 0 0 1 11 0V26m-18.5-1v-2.2a3.5 3.5 0 0 1 5.5-2.8M29 25v-2.2a3.5 3.5 0 0 0-5.5-2.8" />
  </>,
};

export default function IconoArea({ area, className = "" }: { area: Area | null; className?: string }) {
  return (
    <svg className={`${css.icono} ${className}`} viewBox="0 0 32 32" width="32" height="32"
      data-materia={area ?? undefined} aria-hidden="true" focusable="false"
      fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      {area ? PICTOGRAMAS[area] : (
        <path d="M7 5.5h15A2.5 2.5 0 0 1 24.5 8v18l-8-5-8 5V7m3 4h10m-10 4h7" />
      )}
    </svg>
  );
}
