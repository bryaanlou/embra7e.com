import Image from "next/image";
import Link from "next/link";
import { PageEnter } from "@/components/PageEnter";

const PADS = [
  { id: "jingliu", className: "-rotate-12 -translate-x-[72%] translate-y-1" },
  { id: "mizuki", className: "rotate-12 translate-x-[72%] translate-y-1" },
  { id: "kyomi-ryo", className: "-translate-y-1 scale-110" },
];

const GitHubIcon = () => (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

export function EditorSignIn({
  message,
  canSignIn,
}: {
  message?: string;
  canSignIn: boolean;
}) {
  return (
    <PageEnter className="mx-auto max-w-sm space-y-6 sm:pt-10">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface/30 shadow-2xl shadow-black/20">
        <div className="relative flex h-44 items-center justify-center border-b border-border bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-[size:16px_16px]">
          {PADS.map(({ id, className }) => (
            <Image
              key={id}
              src={`/media/glasspads/${id}.webp`}
              alt=""
              width={240}
              height={200}
              loading="eager"
              className={`absolute aspect-[6/5] w-28 rounded-lg object-cover shadow-xl ring-1 ring-border ${className}`}
            />
          ))}
        </div>
        <div className="space-y-6 p-8 text-center">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">Glasspad Chart editor</h1>
            <p className="text-sm text-muted">Limited to my GitHub account.</p>
          </div>
          {message && (
            <p
              role="alert"
              className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-fg"
            >
              {message}
            </p>
          )}
          {canSignIn && (
            // A plain link: this route redirects to another site.
            <a
              href="/api/editor/login"
              className="flex items-center justify-center gap-2.5 rounded-full bg-fg px-5 py-3 text-sm font-semibold text-bg outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              <GitHubIcon />
              Sign in with GitHub
            </a>
          )}
        </div>
      </div>
      <p className="text-center text-sm">
        <Link href="/glasspads" className="text-muted transition-colors hover:text-accent">
          ← Glasspad Chart
        </Link>
      </p>
    </PageEnter>
  );
}
