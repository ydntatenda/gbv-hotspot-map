import Link from 'next/link';

export function Nav() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-base font-semibold tracking-tight text-slate-900">
          SFL <span className="text-slate-400">/ demo</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm text-slate-600">
          <Link href="/report" className="hover:text-slate-900">
            Report
          </Link>
          <Link href="/map" className="hover:text-slate-900">
            Map
          </Link>
          <Link href="/resources" className="hover:text-slate-900">
            Resources
          </Link>
        </nav>
      </div>
    </header>
  );
}
