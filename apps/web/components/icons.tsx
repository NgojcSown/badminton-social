const base = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

export function ChatIcon() {
  return (
    <svg {...base}>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 21 12Z" />
    </svg>
  );
}

export function BellIcon() {
  return (
    <svg {...base}>
      <path d="M6 9a6 6 0 1 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9Z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  );
}

/** The brand mark (trophy), drawn in the mockups' logo tile. */
export function LogoIcon() {
  return (
    <svg {...base} width={18} height={18}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 20h8" />
    </svg>
  );
}

export function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg {...base}>
      {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}

/** 16 px disclosure chevron (nav group, W17). */
export function ChevronDownIcon() {
  return (
    <svg {...base} width={16} height={16}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/** Like action; filled once the post is liked. */
export function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg {...base} width={20} height={20} fill={filled ? "currentColor" : "none"}>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </svg>
  );
}

/** Comment action (speech bubble at 20 px). */
export function CommentIcon() {
  return (
    <svg {...base} width={20} height={20}>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 21 12Z" />
    </svg>
  );
}

/** 16 px check mark (mark all as read). */
export function CheckIcon() {
  return (
    <svg {...base} width={16} height={16}>
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}
