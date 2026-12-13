import { STORE } from "@/lib/store";

/**
 * ShopSphere logo: a shopping bag inside a sphere ring, matching the store
 * name. The same mark is reused in the header, footer, page loader and the
 * favicon (app/icon.svg) so branding stays consistent everywhere.
 */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden focusable={false}>
      <defs>
        <linearGradient id="shopsphere-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="url(#shopsphere-logo)" />
      <ellipse
        cx="24"
        cy="24"
        rx="21"
        ry="8.5"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        transform="rotate(-18 24 24)"
      />
      <path
        d="M17.5 20.5h13l-1.1 12a2 2 0 0 1-2 1.8h-6.8a2 2 0 0 1-2-1.8Z"
        fill="#ffffff"
      />
      <path
        d="M20.5 20.5v-2a3.5 3.5 0 0 1 7 0v2"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Logo({
  markClassName = "h-9 w-9",
  textClassName = "text-xl",
}: {
  markClassName?: string;
  textClassName?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark className={markClassName} />
      <span className={`font-bold tracking-tight text-slate-900 ${textClassName}`}>
        {STORE.nameLead}
        <span className="text-indigo-600">{STORE.nameAccent}</span>
      </span>
    </span>
  );
}
