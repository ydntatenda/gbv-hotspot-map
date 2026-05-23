import Link from 'next/link';

const cards = [
  {
    href: '/report',
    title: 'Report',
    body: 'Submit an anonymous incident. No account, no identifying information stored.',
  },
  {
    href: '/map',
    title: 'Hotspot map',
    body: 'Reported incidents aggregated into spatial clusters via PostGIS.',
  },
  {
    href: '/resources',
    title: 'Resources',
    body: 'Support services sorted by distance from a chosen location.',
  },
];

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-widest text-slate-500">
          Technical demo
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Anonymous incident reporting with geospatial hotspot mapping.
        </h1>
        <p className="max-w-2xl text-base text-slate-600">
          A portfolio project demonstrating a typed FastAPI backend, PostGIS for
          geospatial aggregation, and LLM classification used in an advisory role
          only. All data shown is synthetic.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="block rounded-lg border border-slate-200 bg-white p-5 transition hover:border-slate-400"
          >
            <div className="text-sm font-semibold text-slate-900">
              {card.title}
            </div>
            <div className="mt-2 text-sm leading-relaxed text-slate-600">
              {card.body}
            </div>
          </Link>
        ))}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-600">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">
          Design notes
        </h2>
        <p>
          Reports are anonymous by design: no authentication, no IP or device
          fingerprint stored. The optional reporter reference returned after
          submission is random and not linked to identity. The LLM classifier is
          advisory and never gates access to resources; every visitor sees the
          full resources list regardless of any classification output.
        </p>
      </section>
    </div>
  );
}
