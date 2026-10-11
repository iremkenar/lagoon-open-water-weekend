export interface EntryTileProps {
  href: string;
  title: string;
  description: string;
}

export function EntryTile({ href, title, description }: EntryTileProps) {
  return (
    <a
      href={href}
      className="bg-accent text-on-accent border-button-border flex min-h-32 flex-col justify-between gap-3 rounded-(--lg-radius) border-2 p-5"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="font-heading text-xl font-bold uppercase">{title}</span>
        <svg
          aria-hidden="true"
          focusable="false"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
      <span>{description}</span>
    </a>
  );
}
