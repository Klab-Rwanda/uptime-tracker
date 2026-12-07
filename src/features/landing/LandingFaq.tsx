import { Link } from 'react-router-dom';

type Question = { question: string; answer: React.ReactNode };

const QUESTIONS: Question[] = [
  {
    question: 'What can I monitor?',
    answer: 'Websites and APIs over HTTP or HTTPS, server ports such as a database or mail server, and domain names. Each monitor belongs to a project, so related checks stay together.',
  },
  {
    question: 'Can I monitor cron jobs and background workers?',
    answer: (
      <>
        Yes, with an SDK monitor. Your job calls a secret heartbeat URL when it finishes, and PulseMonitor opens an incident if the call stops arriving or reports a failure.{' '}
        <Link to="/docs/sdk" className="landing-focus rounded font-semibold text-[var(--pm-blue)] underline-offset-4 hover:underline">Read the SDK integration guide</Link>.
      </>
    ),
  },
  {
    question: 'How will my team know when something goes down?',
    answer: 'By email, in Slack, or through a webhook to your own system. You choose the notification channels for each monitor.',
  },
  {
    question: 'Can my customers see the status too?',
    answer: 'Yes. Publish a status page and choose which services appear on it. Visitors see service names and statuses, not your URLs or error details.',
  },
  {
    question: 'What about planned maintenance?',
    answer: 'Schedule a maintenance window. Alerts are silenced for the monitors it covers, and the status page shows the work as maintenance.',
  },
  {
    question: 'Can I invite my team?',
    answer: 'Yes. Invite people to your organization by email and give each person the access they need.',
  },
  {
    question: 'What does it cost?',
    answer: 'Plan details are still being finalized. You can create an account today and talk with us about what your team needs.',
  },
];

/** Common questions, shown between pricing and the footer. */
export const LandingFaq = ({ arrival = false, eyebrow }: { arrival?: boolean; eyebrow: React.ReactNode }) => (
  <section id="faq" tabIndex={-1} aria-labelledby="faq-heading" className={`landing-content-section scroll-mt-20 px-5 py-20 sm:px-6 lg:px-0 lg:py-24 ${arrival ? 'is-arrival' : ''}`}>
    <div className="mx-auto grid max-w-[1120px] gap-10 lg:grid-cols-12">
      <div className="scroll-reveal lg:col-span-4">
        {eyebrow}
        <h2 id="faq-heading" className="landing-section-heading mt-4 text-[30px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[38px]">Questions, answered.</h2>
        <p className="mt-4 text-pretty text-[15px] leading-7 text-[var(--pm-body)]">
          Something missing?{' '}
          <a href="https://github.com/Klab-Rwanda/uptime-tracker/issues" target="_blank" rel="noreferrer" className="landing-focus rounded font-semibold text-[var(--pm-blue)] underline-offset-4 hover:underline">Ask us on GitHub</a>.
        </p>
      </div>
      <div className="scroll-reveal divide-y divide-[var(--pm-border)] border-y border-[var(--pm-border)] lg:col-span-8">
        {QUESTIONS.map(({ question, answer }) => (
          <details key={question} className="landing-faq-item group">
            <summary className="landing-focus flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded py-5 text-left text-base font-semibold text-[var(--pm-ink)] [&::-webkit-details-marker]:hidden">
              {question}
              <span aria-hidden="true" className="material-symbols-outlined landing-faq-icon shrink-0 text-[22px] text-[var(--pm-blue)]">add</span>
            </summary>
            <p className="max-w-2xl pb-6 pr-10 text-[15px] leading-7 text-[var(--pm-body)]">{answer}</p>
          </details>
        ))}
      </div>
    </div>
  </section>
);
