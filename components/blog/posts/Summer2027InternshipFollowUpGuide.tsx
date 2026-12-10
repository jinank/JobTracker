import Link from "next/link";
import { BlogFigure } from "@/components/blog/BlogFigure";

const FOLLOW_UP_WINDOWS = [
  {
    when: "1–2 business days",
    what: "Thank-you note after an interview, career-fair chat, or informational call.",
  },
  {
    when: "7–10 business days",
    what: "A short check-in if the posting named a decision date that has passed, or if a recruiter asked you to write back.",
  },
  {
    when: "2 weeks",
    what: "One polite follow-up on an application that never got a reply, sent to a recruiter or the address on the posting.",
  },
  {
    when: "After one follow-up",
    what: "Stop repeating the same note. Apply elsewhere and only write again if they reply or a new role opens.",
  },
];

export function Summer2027InternshipFollowUpGuide() {
  return (
    <>
      <p>
        A <strong>summer 2027 internship follow-up</strong> is a short, specific note after you apply,
        interview, or meet a recruiter. It is not a second application, and it is not a daily nudge.
        Most students either never write, or they send the same paragraph to every company until the
        inbox goes quiet.
      </p>
      <p>
        This guide covers when to write, who should get the email, what to include, and how to track
        the reply so you are not guessing from memory. Use it with the{" "}
        <Link href="/blog/2027-summer-internships-complete-us-guide" className="font-semibold text-scale-purple hover:underline">
          2027 summer internships guide
        </Link>{" "}
        if you are still building the search, and with{" "}
        <Link href="/find-internships" className="font-semibold text-scale-purple hover:underline">
          company career pages
        </Link>{" "}
        when you need the next role to apply to.
      </p>

      <BlogFigure
        src="/blog/2027-summer-complete-gmail.webp"
        alt="Gmail inbox used to track summer 2027 internship application follow-ups"
        caption="Keep each follow-up tied to the company and role so you can see who still owes you a reply."
      />

      <h2 className="pt-2 text-2xl font-bold text-slate-900">
        Quick answer: when should you follow up?
      </h2>
      <p>
        Wait until there is a reason to write. A reason is a date they gave you, an interview you
        just finished, or about two weeks of silence on an application you submitted on the company
        site. Writing the next morning only adds noise.
      </p>
      <ul className="list-disc space-y-2 pl-6">
        {FOLLOW_UP_WINDOWS.map((row) => (
          <li key={row.when}>
            <strong>{row.when}:</strong> {row.what}
          </li>
        ))}
      </ul>

      <h2 className="pt-2 text-2xl font-bold text-slate-900">Who should get the email</h2>
      <p>Send one note to one person. Pick the first match:</p>
      <ol className="list-decimal space-y-2 pl-6">
        <li>The recruiter or coordinator who already emailed you.</li>
        <li>The person you spoke with at a career fair or info session, if they gave you an address.</li>
        <li>The contact listed on the internship posting.</li>
        <li>
          A campus recruiter you can find through{" "}
          <Link href="/find-mentors" className="font-semibold text-scale-purple hover:underline">
            mentor and recruiter search
          </Link>
          , if the posting has no contact and two weeks have passed.
        </li>
      </ol>
      <p>
        Do not email a general careers inbox and three employees the same day. If you do not have a
        name, use the posting contact once, then spend the time on a new application.
      </p>

      <h2 className="pt-2 text-2xl font-bold text-slate-900">What to put in the follow-up</h2>
      <p>Keep it under 120 words. The reader should know who you are without opening an attachment.</p>
      <ul className="list-disc space-y-2 pl-6">
        <li>Subject line with the role title and your name.</li>
        <li>The date you applied, or the date of the interview.</li>
        <li>One sentence on why that team is still the one you want.</li>
        <li>A single question, such as the timing of the next step.</li>
        <li>Your phone number and the email you applied with.</li>
      </ul>
      <p>A usable note looks like this:</p>
      <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
        Subject: Summer 2027 software engineering intern, follow-up from Priya Shah
        <br />
        <br />
        Hello Jordan,
        <br />
        <br />
        I applied on March 2 for the Summer 2027 software engineering internship in New York. I am a
        junior studying computer science, and the payments team is still my first choice because of
        the internship project described on the posting. Could you share when candidates should expect
        an update? I am happy to send anything else you need.
        <br />
        <br />
        Thank you,
        <br />
        Priya Shah
      </p>
      <p>
        Skip a new resume unless they asked for one. Skip “just bumping this” on a thread they never
        answered. Skip asking if they received the application when the company site already sent a
        confirmation.
      </p>

      <h2 className="pt-2 text-2xl font-bold text-slate-900">After an interview</h2>
      <p>
        Send a thank-you the same day or the next morning. Name one topic from the conversation so
        the note cannot be reused for every company. If they described a next round, restate the date
        you heard. Then practice that round in{" "}
        <Link href="/practice-interviews" className="font-semibold text-scale-purple hover:underline">
          mock interviews
        </Link>{" "}
        before it happens.
      </p>
      <p>
        If a week passes after they said you would hear back, one short note is enough: thank them,
        mention the role, and ask whether the timeline has changed. Do not add a new story about why
        you should be hired.
      </p>

      <h2 className="pt-2 text-2xl font-bold text-slate-900">Track the reply, not just the send</h2>
      <p>
        A follow-up only helps if you know whether you already sent one. For each application, record
        the company, role, date applied, date of the last note, and who you wrote to. The{" "}
        <Link href="/tracker" className="font-semibold text-scale-purple hover:underline">
          application tracker
        </Link>{" "}
        can pull those threads from Gmail so a recruiter reply does not sit in a promotions tab.
      </p>
      <p>
        If you still use a sheet, add a “next follow-up” date and clear it when you send the note.
        The point of{" "}
        <Link
          href="/blog/track-internship-applications-without-spreadsheet"
          className="font-semibold text-scale-purple hover:underline"
        >
          tracking applications without a spreadsheet
        </Link>{" "}
        is the same: one status per company and role, including “followed up” and “closed.”
      </p>

      <h2 className="pt-2 text-2xl font-bold text-slate-900">When silence means move on</h2>
      <p>
        One unanswered follow-up is a result. Large programs often reject in bulk, and many never
        send a note. After that single check-in, put the role in a closed pile and open the next
        posting. Remote roles have their own timing, covered in the{" "}
        <Link href="/blog/remote-summer-2027-internships" className="font-semibold text-scale-purple hover:underline">
          remote summer 2027 internship guide
        </Link>
        .
      </p>
      <p>Write again only if:</p>
      <ul className="list-disc space-y-2 pl-6">
        <li>They reply and ask you to wait until a new date.</li>
        <li>You finished a new project that matches the job description.</li>
        <li>The same team posts a different summer 2027 internship.</li>
      </ul>

      <h2 className="pt-2 text-2xl font-bold text-slate-900">Follow-up checklist</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>Confirmation email saved with the company and role.</li>
        <li>One contact chosen, not a list of five.</li>
        <li>Subject line includes the internship title and your name.</li>
        <li>The note states the date you applied or interviewed.</li>
        <li>One question about timing, and no attachment unless requested.</li>
        <li>Send date logged so you do not follow up twice.</li>
        <li>Reply, rejection, or silence marked before you apply to the next company.</li>
      </ul>
      <p>
        Follow-up is a calendar habit. Apply, wait for a real reason to write, send one clear note,
        and keep searching while you wait.
      </p>
    </>
  );
}
