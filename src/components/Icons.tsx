import type { JSX } from 'preact';

interface IconProps {
  size?: number;
  className?: string;
}

const TARGET_STROKE_PX = 1.65;

/**
 * All icons are authored natively on a 16x16 grid with normalized optical stroke weight
 * so strokes stay crisp and uniform across 13px-18px inside the compact popup.
 */
function Svg({
  size = 16,
  strokePx = TARGET_STROKE_PX,
  className,
  children,
}: IconProps & { strokePx?: number; children: JSX.Element | JSX.Element[] }) {
  const strokeWidth = Number(((strokePx * 16) / size).toFixed(2));
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width={strokeWidth}
      stroke-linecap="round"
      stroke-linejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function FolderIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M1.75 4.25a1.5 1.5 0 0 1 1.5-1.5h3.1l1.35 1.5h5.05a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-9.5a1.5 1.5 0 0 1-1.5-1.5Z" />
    </Svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="7" cy="7" r="4.65" />
      <path d="m10.4 10.4 3.6 3.6" />
    </Svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M13.5 8h-11M7 3.5 2.5 8 7 12.5" />
    </Svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...props} strokePx={1.45}>
      <path d="M5.75 3.25 10.5 8l-4.75 4.75" />
    </Svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Svg {...props} strokePx={1.45}>
      <path d="M3.25 5.75 8 10.5l4.75-4.75" />
    </Svg>
  );
}

export function XIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m4 4 8 8M12 4l-8 8" />
    </Svg>
  );
}

export function BookmarkIcon(props: IconProps) {
  return (
    <Svg {...props} strokePx={1.5}>
      <path d="M3.5 3.75A1.75 1.75 0 0 1 5.25 2h5.5A1.75 1.75 0 0 1 12.5 3.75v9.15a.65.65 0 0 1-1.03.52L8.4 11.2a.7.7 0 0 0-.8 0l-3.07 2.22a.65.65 0 0 1-1.03-.52Z" />
    </Svg>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M1.5 8S4 3.25 8 3.25 14.5 8 14.5 8 12 12.75 8 12.75 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="1.9" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.4 3.55A6.8 6.8 0 0 1 8 3.35C12 3.35 14.5 8 14.5 8a10.6 10.6 0 0 1-1.9 2.65" />
      <path d="M4.2 5.35A10.7 10.7 0 0 0 1.5 8S4 12.65 8 12.65c1.15 0 2.2-.28 3.15-.7" />
      <path d="m2.25 2.25 11.5 11.5" />
    </Svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Svg {...props} strokePx={1.5}>
      <circle cx="8" cy="8" r="2" />
      <path d="M12.93 9.75a1.1 1.1 0 0 0 .22 1.21l.04.04a1.33 1.33 0 0 1-1.88 1.88l-.04-.04a1.1 1.1 0 0 0-1.21-.22 1.1 1.1 0 0 0-.67 1.01v.11a1.33 1.33 0 0 1-2.66 0v-.06a1.1 1.1 0 0 0-.72-1.01 1.1 1.1 0 0 0-1.21.22l-.04.04a1.33 1.33 0 1 1-1.88-1.88l.04-.04a1.1 1.1 0 0 0 .22-1.21 1.1 1.1 0 0 0-1.01-.67h-.11a1.33 1.33 0 0 1 0-2.66h.06a1.1 1.1 0 0 0 1.01-.72 1.1 1.1 0 0 0-.22-1.21l-.04-.04a1.33 1.33 0 1 1 1.88-1.88l.04.04a1.1 1.1 0 0 0 1.21.22h.05a1.1 1.1 0 0 0 .67-1.01v-.11a1.33 1.33 0 0 1 2.66 0v.06a1.1 1.1 0 0 0 .67 1.01 1.1 1.1 0 0 0 1.21-.22l.04-.04a1.33 1.33 0 1 1 1.88 1.88l-.04.04a1.1 1.1 0 0 0-.22 1.21v.05a1.1 1.1 0 0 0 1.01.67h.11a1.33 1.33 0 0 1 0 2.66h-.06a1.1 1.1 0 0 0-1.01.67Z" />
    </Svg>
  );
}

export function ExternalLinkIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.75 3H3.5A1.5 1.5 0 0 0 2 4.5v8A1.5 1.5 0 0 0 3.5 14h8a1.5 1.5 0 0 0 1.5-1.5V9.25" />
      <path d="M9.5 2H14v4.5M14 2 7.25 8.75" />
    </Svg>
  );
}

export function AppWindowIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.75" />
      <path d="M1.75 6.25h12.5" />
    </Svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5.25" y="5.25" width="8.75" height="8.75" rx="1.5" />
      <path d="M3 10.75h-.25A1.25 1.25 0 0 1 1.5 9.5v-6.75A1.25 1.25 0 0 1 2.75 1.5H9.5a1.25 1.25 0 0 1 1.25 1.25V3" />
    </Svg>
  );
}

export function AutoThemeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 2.25a5.75 5.75 0 0 1 0 11.5Z" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="2.65" fill="currentColor" stroke="none" />
      <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.15 1.15M11.45 11.45l1.15 1.15M12.6 3.4l-1.15 1.15M4.55 11.45 3.4 12.6" />
    </Svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M13.1 9.65A5.5 5.5 0 0 1 6.35 2.9a5.65 5.65 0 1 0 6.75 6.75Z" />
    </Svg>
  );
}

export function VerticalLayoutIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="2" width="10" height="12" rx="1.5" />
      <path d="M3 6h10M3 10h10" />
    </Svg>
  );
}

export function HorizontalLayoutIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="1.75" y="3" width="12.5" height="10" rx="1.5" />
      <path d="M6 3v10M10 3v10" />
    </Svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 7.6v3.4" />
      <circle cx="8" cy="4.9" r="0.95" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function PencilIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M11.35 2.4a1.65 1.65 0 0 1 2.33 2.33L5.6 12.8l-3.2.8.8-3.2Z" />
      <path d="m9.85 3.9 2.33 2.33" />
    </Svg>
  );
}
