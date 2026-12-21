export type MarketingFaqItem = {
  q: string;
  a: string;
};

/** Visible homepage FAQ — also the source for FAQPage JSON-LD. */
export const MARKETING_FAQ_ITEMS: MarketingFaqItem[] = [
  {
    q: "What does SuperInterns do with my Gmail?",
    a: "We request minimal, read-only access and only look for job-related threads, confirmations, assessments, interview invites, offers. You can revoke access anytime from your Google account, and Gmail is optional to start.",
  },
  {
    q: "How is this different from LinkedIn or Handshake?",
    a: "Internship listings come straight from company career pages, not crowded job boards. And instead of you maintaining a spreadsheet, AI builds your pipeline from your own inbox.",
  },
  {
    q: "What if the AI gets a status wrong?",
    a: "Click and fix it. You can edit any application's company, role, or stage whenever the AI misreads something.",
  },
  {
    q: "What is Auto Apply?",
    a: "Save your resume and apply profile, then click Auto Apply on a listing. We submit your application on the company career page. Credits are $1 for 10 applications on any account, and a credit is returned if an application doesn't go through. If a listing isn't supported, apply on the company site instead.",
  },
  {
    q: "I'm not a student. Can I use it?",
    a: "Starter Plan is $4.99/month with the core toolkit. Pro Plan is $9.99/month for unlimited tracking. Premium is $49 lifetime with a free portfolio website. Auto Apply credits are separate: $1 for 10 applications.",
  },
];
