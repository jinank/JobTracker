const OFFER_URL = "https://thakkerjinank.gumroad.com/l/us-recruiter-directory";

const FACTS = [
  { label: "Verified emails" },
  { label: "Weekly updates" },
  { label: "Lifetime access" },
];

export function LandingRecruiterOfferBanner() {
  return (
    <section
      id="recruiter-directory"
      className="landing-section relative px-4 pb-4 pt-2 sm:px-6"
      aria-labelledby="recruiter-offer-heading"
    >
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[1.75rem] border border-scale-purple/15 bg-white shadow-scale-soft">
        <div className="grid items-center gap-8 bg-gradient-to-br from-white via-white to-scale-lavender/80 px-6 py-8 sm:px-10 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(280px,420px)] lg:gap-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-scale-purple">
              Exclusive for SuperInterns
            </p>
            <h2
              id="recruiter-offer-heading"
              className="mt-3 max-w-xl text-3xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-4xl"
            >
              3,000+ verified US recruiter contacts
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
              Reach recruiters directly at Microsoft, Amazon, Deloitte, JPMorgan Chase, and more.
              Pay once, open the Google Sheet, and start reaching out today.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {FACTS.map((fact) => (
                <span
                  key={fact.label}
                  className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
                >
                  {fact.label}
                </span>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-end gap-3">
              <p className="flex items-end gap-2">
                <span className="mb-1 text-lg font-semibold text-slate-400 line-through">$50</span>
                <span className="text-4xl font-extrabold tracking-tight text-slate-900">$10</span>
              </p>
              <p className="mb-1 text-xs font-medium text-slate-500">One-time purchase</p>
            </div>

            <a
              href={OFFER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Get instant access for $10
            </a>
            <p className="mt-3 text-xs text-slate-400">
              Checked and updated every week. No subscription.
            </p>
          </div>

          <div className="relative hidden sm:block" aria-hidden>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
              <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
                <span className="ml-2 truncate text-[11px] text-slate-400">US Recruiter Directory</span>
              </div>
              <div className="grid grid-cols-4 bg-scale-purple px-3 py-2 text-[10px] font-semibold text-white">
                <span>Name</span>
                <span>Email</span>
                <span>Company</span>
                <span>Status</span>
              </div>
              <div className="space-y-2 px-3 py-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="grid grid-cols-4 gap-2">
                    <span className="h-2 rounded-full bg-slate-200" />
                    <span className="h-2 rounded-full bg-slate-100" />
                    <span className="h-2 rounded-full bg-violet-100" />
                    <span className="h-2 w-8 rounded-full bg-emerald-100" />
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-3 left-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-card">
              <p className="text-sm font-semibold text-slate-900">One-time purchase</p>
              <p className="text-xs text-slate-500">With lifetime access</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
