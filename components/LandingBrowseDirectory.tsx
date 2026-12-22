import Link from "next/link";
import { ROLE_CATEGORIES, WORK_TYPES } from "@/lib/jobs/constants";
import { buildInternshipSearchUrl } from "@/lib/findJobsFilters";
import {
  INTERNSHIP_LOCATION_INDEX_PATH,
  INTERNSHIP_LOCATION_PAGES,
} from "@/lib/internshipLocationPages";

type LinkItem = { label: string; href: string };

function LinkColumn({ title, links }: { title: string; links: LinkItem[] }) {
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">{title}</h3>
      <ul className="mt-3 space-y-2">
        {links.map((item) => (
          <li key={item.href + item.label}>
            <Link
              href={item.href}
              className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const FEATURED_SEARCHES: LinkItem[] = [
  { label: "Software engineer intern", href: buildInternshipSearchUrl({ search: "software engineer" }) },
  { label: "Product manager intern", href: buildInternshipSearchUrl({ search: "product" }) },
  { label: "Marketing intern", href: buildInternshipSearchUrl({ search: "marketing" }) },
  { label: "Data science intern", href: buildInternshipSearchUrl({ search: "data" }) },
  { label: "Finance intern", href: buildInternshipSearchUrl({ search: "finance" }) },
  { label: "Design intern", href: buildInternshipSearchUrl({ search: "design" }) },
];

const BROWSE_BY_TYPE: LinkItem[] = [
  { label: "All internships", href: "/find-internships" },
  { label: "Posted this week", href: buildInternshipSearchUrl({ postedPreset: "week" }) },
  ...WORK_TYPES.map((w) => ({
    label: `${w} internships`,
    href: buildInternshipSearchUrl({ workType: w }),
  })),
  { label: "Internships by state", href: INTERNSHIP_LOCATION_INDEX_PATH },
  { label: "Y Combinator startups", href: "/y-combinator-summer-2027-internships" },
];

export function LandingBrowseDirectory() {
  const byField: LinkItem[] = ROLE_CATEGORIES.filter((r) => r !== "All roles").map((role) => ({
    label: role,
    href: buildInternshipSearchUrl({ roleCategory: role }),
  }));

  const byState: LinkItem[] = INTERNSHIP_LOCATION_PAGES.filter((p) => p.kind === "state")
    .slice(0, 24)
    .map((p) => ({
      label: p.footerLabel ?? p.heading.replace(/ Summer 2027 Internships$/i, ""),
      href: p.path,
    }));

  return (
    <section className="border-t border-slate-200 bg-white py-12 sm:py-16" aria-labelledby="browse-directory-heading">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 id="browse-directory-heading" className="sr-only">
          Browse internships
        </h2>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <LinkColumn title="By field" links={byField} />
          <LinkColumn title="Featured searches" links={FEATURED_SEARCHES} />
          <LinkColumn title="Browse by type" links={BROWSE_BY_TYPE} />
          <LinkColumn title="By location" links={byState} />
        </div>
        <p className="mt-10 text-center text-sm">
          <Link href={INTERNSHIP_LOCATION_INDEX_PATH} className="font-semibold text-blue-600 hover:underline">
            See all internship locations →
          </Link>
        </p>
      </div>
    </section>
  );
}