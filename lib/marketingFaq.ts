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
    a: "Save your resume and apply profile, then click Auto Apply on a listing. We submit your application on the company career page. New accounts currently get 10 free applications (festive sign-up offer). After that, packs are $1 for 10 applications, and a credit is returned if an application doesn't go through. If a listing isn't supported, apply on the company site instead.",
  },
  {
    q: "Can I get more free Auto Applies by referring a friend?",
    a: "Yes. Every student can share a referral link from Tracker or Find internships. When a friend creates an account with that link, you get 25 free Auto Apply applications. Your friend still gets the new-account Auto Applies.",
  },
  {
    q: "I'm not a student. Can I use it?",
    a: "Yes. Internship search, tracking, mock interviews, and mentor search are free with an account. Auto Apply credits are $1 for 10 applications.",
  },
];
