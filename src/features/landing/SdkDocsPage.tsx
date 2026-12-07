import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';

const API = 'https://uptime-tracker-api.onrender.com';

const SECTIONS = [
  ['when', 'When to use it'],
  ['create', '1. Create the monitor'],
  ['report', '2. Report from your code'],
  ['next', '3. What happens next'],
  ['errors', '4. Answers and errors'],
  ['checklist', '5. Checklist'],
] as const;

const EXAMPLES = [
  {
    id: 'shell',
    label: 'Shell / cron',
    code: `# crontab: run the backup at 02:00, then report how it went
0 2 * * * /opt/backup.sh && curl -fsS -m 10 --retry 3 "$UPTIME_URL" \\
          || curl -fsS -m 10 --retry 3 "$UPTIME_URL?status=fail&msg=backup%20script%20failed"`,
  },
  {
    id: 'python',
    label: 'Python',
    code: `import os
import time
import httpx

UPTIME_URL = os.environ["UPTIME_URL"]  # the full heartbeat URL


def report(status: str = "up", msg: str | None = None, duration_ms: int | None = None) -> None:
    """Never let monitoring break the job itself."""
    params = {"status": status}
    if msg:
        params["msg"] = msg[:1000]
    if duration_ms is not None:
        params["duration_ms"] = duration_ms
    try:
        httpx.post(UPTIME_URL, params=params, timeout=10)
    except httpx.HTTPError:
        pass  # a missed heartbeat is reported anyway


started = time.monotonic()
try:
    run_backup()
except Exception as exc:
    report("fail", msg=f"{type(exc).__name__}: {exc}", duration_ms=int((time.monotonic() - started) * 1000))
    raise
report("up", duration_ms=int((time.monotonic() - started) * 1000))`,
  },
  {
    id: 'node',
    label: 'Node.js',
    code: `// Node.js 18 or newer
const UPTIME_URL = process.env.UPTIME_URL;

async function report(status = "up", { msg, durationMs } = {}) {
  const url = new URL(UPTIME_URL);
  url.searchParams.set("status", status);
  if (msg) url.searchParams.set("msg", String(msg).slice(0, 1000));
  if (durationMs !== undefined) url.searchParams.set("duration_ms", String(durationMs));
  try {
    await fetch(url, { method: "POST", signal: AbortSignal.timeout(10_000) });
  } catch {
    // never let monitoring break the job itself
  }
}

const started = Date.now();
try {
  await runJob();
  await report("up", { durationMs: Date.now() - started });
} catch (err) {
  await report("fail", { msg: err.message, durationMs: Date.now() - started });
  throw err;
}`,
  },
  {
    id: 'powershell',
    label: 'PowerShell',
    code: `# Windows Task Scheduler
try {
    & C:\\jobs\\export.ps1
    Invoke-RestMethod -Method Post -Uri $env:UPTIME_URL -TimeoutSec 10
} catch {
    $msg = [uri]::EscapeDataString($_.Exception.Message)
    Invoke-RestMethod -Method Post -Uri "$($env:UPTIME_URL)?status=fail&msg=$msg" -TimeoutSec 10
    throw
}`,
  },
  {
    id: 'actions',
    label: 'GitHub Actions',
    code: `      - name: Report success to PulseMonitor
        if: success()
        run: curl -fsS -m 10 --retry 3 "\${{ secrets.UPTIME_URL }}"
      - name: Report failure to PulseMonitor
        if: failure()
        run: curl -fsS -m 10 --retry 3 "\${{ secrets.UPTIME_URL }}?status=fail&msg=workflow%20failed"`,
  },
];

const CREATE_REQUEST = `POST /v1/monitors/batch
Authorization: Bearer <token>
Content-Type: application/json

{
  "organization_id": "<organization id>",
  "project_id": "<project id>",
  "monitors": [
    {"type": "sdk", "name": "Nightly backup", "interval_seconds": 86400}
  ]
}`;

const CREATE_RESPONSE = `{
  "data": [
    {
      "id": "…",
      "type": "push",
      "name": "Nightly backup",
      "interval_seconds": 86400,
      "push_token": "kD3…43 characters…",
      "push_path": "/v1/push/kD3…"
    }
  ]
}`;

const OK_RESPONSE = `{
  "data": {
    "ok": true,
    "monitor_id": "…",
    "status": "up",
    "received_at": "2026-12-07T02:00:04+00:00"
  }
}`;

const CodeBlock = ({ code, label }: { code: string; label: string }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="sdk-code relative mt-4 overflow-hidden rounded-xl border border-[var(--pm-border)] bg-[#0f1830]">
      <button type="button" onClick={copy} aria-label={`Copy ${label}`} className="landing-focus absolute right-2 top-2 rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20">
        {copied ? 'Copied' : 'Copy'}
      </button>
      <pre className="overflow-x-auto p-4 pr-20 text-[13px] leading-6 text-[#e6edff]"><code className="landing-mono">{code}</code></pre>
    </div>
  );
};

const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--pm-border)]">
    <table className="w-full min-w-[520px] text-left text-sm">
      <thead className="bg-[var(--pm-raised)] text-[var(--pm-ink)]">
        <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-[var(--pm-border)] text-[var(--pm-body)]">
        {rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} className="px-4 py-3 align-top leading-6">{cell}</td>)}</tr>)}
      </tbody>
    </table>
  </div>
);

const C = ({ children }: { children: ReactNode }) => <code className="landing-mono rounded bg-[var(--pm-accent-soft)] px-1.5 py-0.5 text-[13px] text-[var(--pm-ink)]">{children}</code>;

const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24 border-t border-[var(--pm-border)] pt-10">
    <h2 id={`${id}-heading`} className="text-2xl font-bold tracking-[-0.02em] text-[var(--pm-ink)]">{title}</h2>
    <div className="mt-4 space-y-4 text-[15px] leading-7 text-[var(--pm-body)]">{children}</div>
  </section>
);

/** Public guide: report heartbeats from your own code with an SDK (push) monitor. */
export const SdkDocsPage = () => {
  const [tab, setTab] = useState<string>(EXAMPLES[0].id);
  const example = EXAMPLES.find((e) => e.id === tab) ?? EXAMPLES[0];

  useEffect(() => {
    document.title = 'SDK integration guide · PulseMonitor';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="landing-page min-h-screen bg-white text-[var(--pm-ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--pm-border)] bg-[var(--pm-surface)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-0">
          <Link to="/" className="landing-focus inline-flex rounded-md" aria-label="PulseMonitor home"><Logo size="sm" nameClassName="text-base text-[var(--pm-ink)]" /></Link>
          <div className="flex items-center gap-2.5">
            <Link to="/" className="landing-focus hidden rounded px-3 py-2 text-sm font-semibold text-[var(--pm-body)] hover:text-[var(--pm-ink)] sm:inline-flex">Back to home</Link>
            <Link to="/signup" className="landing-primary-cta landing-focus inline-flex min-h-11 items-center rounded-lg bg-[var(--pm-cta-bg)] px-4 text-sm font-semibold text-[var(--pm-ink)]">Start Free Trial</Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1120px] gap-10 px-5 py-12 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-0 lg:py-16">
        <nav aria-label="On this page" className="hidden lg:block">
          <div className="sticky top-24">
            <p className="text-sm font-semibold text-[var(--pm-ink)]">On this page</p>
            <ul className="mt-3 space-y-2 border-l border-[var(--pm-border)] text-sm">
              {SECTIONS.map(([id, label]) => (
                <li key={id}><a href={`#${id}`} className="landing-focus -ml-px block border-l border-transparent py-0.5 pl-4 text-[var(--pm-body)] hover:border-[var(--pm-blue)] hover:text-[var(--pm-ink)]">{label}</a></li>
              ))}
            </ul>
          </div>
        </nav>

        <main className="min-w-0 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pm-blue)]">Developer guide</p>
          <h1 className="mt-4 text-[34px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[42px]">SDK integration: heartbeat monitors</h1>
          <p className="mt-5 text-pretty text-lg leading-8 text-[var(--pm-body)]">
            Most monitors check your site from the outside. An SDK monitor works the other way round: your code calls PulseMonitor to say “I ran” or “I failed”. If those calls stop arriving, PulseMonitor opens an incident and alerts your team.
          </p>

          <div className="mt-12 space-y-12">
            <Section id="when" title="When to use it">
              <p>Use it for anything that can’t be checked from outside:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>cron jobs and scheduled tasks, such as backups, reports and invoices</li>
                <li>queue workers and background services</li>
                <li>apps behind a firewall or on a private network</li>
                <li>jobs that must report their own failure, like “the backup ran but the disk was full”</li>
              </ul>
              <p>In the API an SDK monitor is a monitor of type <C>push</C>. <C>sdk</C> is accepted as the same thing when creating it.</p>
            </Section>

            <Section id="create" title="1. Create the monitor">
              <p>An SDK monitor belongs to a project, like every monitor. The project needs a URL.</p>
              <p><strong className="text-[var(--pm-ink)]">In the app:</strong> Monitor › Create monitor › select the project › tick <strong className="text-[var(--pm-ink)]">SDK</strong>.</p>
              <p><strong className="text-[var(--pm-ink)]">With the API</strong> (a login token, or an API key with the <C>monitors:write</C> scope):</p>
              <CodeBlock label="create request" code={CREATE_REQUEST} />
              <p>The answer contains the monitor’s secret URL:</p>
              <CodeBlock label="create response" code={CREATE_RESPONSE} />
              <p>Your heartbeat URL is the API address followed by <C>push_path</C>, for example:</p>
              <CodeBlock label="heartbeat URL" code={`${API}/v1/push/kD3...`} />
              <p>Set <C>interval_seconds</C> to how often your code runs: 60 for every minute, 3600 for hourly, 86400 for daily.</p>
              <div className="rounded-xl border border-[var(--pm-warning)]/40 bg-[var(--pm-raised)] p-4">
                <p className="font-semibold text-[var(--pm-ink)]">Keep the token secret</p>
                <p className="mt-1">Anyone with the URL can report heartbeats for this monitor. Store it like a password, in an environment variable or a secret manager, never in public code or a browser. If it leaks, delete the monitor and create a new one to get a new token.</p>
              </div>
            </Section>

            <Section id="report" title="2. Report from your code">
              <p>Send one request when the work is done. <C>POST</C> and <C>GET</C> do the same thing. Everything goes in the query string, and no login is needed: the token in the URL is the proof.</p>
              <Table
                head={['Parameter', 'Value', 'Meaning']}
                rows={[
                  [<C key="s">status</C>, <><C>up</C> (also success, ok) or <C>down</C> (also fail, failed, error)</>, 'Optional, default up'],
                  [<C key="m">msg</C>, 'text, up to 1000 characters', 'Optional. Why it failed, shown on the incident and in alerts'],
                  [<C key="d">duration_ms</C>, 'whole number, 0 to 86 400 000', 'Optional. How long the work took, shown in charts and uptime reports'],
                ]}
              />
              <div className="pt-2">
                <div role="tablist" aria-label="Code examples" className="flex flex-wrap gap-2">
                  {EXAMPLES.map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      id={`tab-${id}`}
                      aria-selected={tab === id}
                      aria-controls="sdk-example"
                      onClick={() => setTab(id)}
                      className={`landing-focus min-h-10 rounded-lg border px-3.5 text-sm font-semibold ${tab === id ? 'border-[var(--pm-blue)] bg-[var(--pm-accent-soft)] text-[var(--pm-ink)]' : 'border-[var(--pm-border)] text-[var(--pm-body)] hover:text-[var(--pm-ink)]'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div id="sdk-example" role="tabpanel" aria-labelledby={`tab-${example.id}`}>
                  <CodeBlock label={`${example.label} example`} code={example.code} />
                </div>
              </div>
              <p><strong className="text-[var(--pm-ink)]">A long-running service:</strong> report on a timer, for example every 60 seconds with <C>interval_seconds: 60</C>, from a loop that only runs while the service is healthy.</p>
            </Section>

            <Section id="next" title="3. What happens next">
              <Table
                head={['Situation', 'Result']}
                rows={[
                  ['A heartbeat with status=up arrives', 'The monitor is up. An open incident is resolved and a “back up” alert is sent.'],
                  ['A heartbeat with status=fail arrives', 'Recorded as a failed check. After repeated failures an incident opens and alerts go out by email, webhook or Slack with your msg.'],
                  ['No heartbeat in time', 'Recorded as down, for example “No heartbeat received for 2h”. Repeated, it opens an incident.'],
                ]}
              />
              <p>“In time” means <C>interval_seconds</C> plus a grace period for a slow job or network: 20% of the interval, at least 1 minute and at most 1 hour.</p>
              <Table
                head={['interval_seconds', 'Late after']}
                rows={[['60 (every minute)', '2 minutes'], ['3600 (hourly)', '1 hour 12 minutes'], ['86400 (daily)', '25 hours']]}
              />
              <p>During a maintenance window that covers the monitor, alerts are silenced and the status page shows maintenance. See heartbeats with <C>GET /v1/monitors/{'{id}'}/heartbeats</C> and uptime with <C>GET /v1/monitors/{'{id}'}/uptime</C>.</p>
            </Section>

            <Section id="errors" title="4. Answers and errors">
              <p>A successful heartbeat answers <C>200</C>:</p>
              <CodeBlock label="success response" code={OK_RESPONSE} />
              <Table
                head={['Code', 'error.code', 'Meaning and what to do']}
                rows={[
                  ['404', <C key="a">push_monitor_not_found</C>, 'Wrong or deleted token: check the URL'],
                  ['409', <C key="b">monitor_paused</C>, 'The monitor is paused in the app: resume it, or stop reporting'],
                  ['403', <C key="c">organization_suspended</C>, 'The organization is suspended: contact support'],
                  ['422', <C key="d">validation_error</C>, 'Unknown status word, or duration_ms out of range'],
                  ['429', <C key="e">rate_limit_exceeded</C>, 'More than one heartbeat per second: wait Retry-After seconds'],
                ]}
              />
              <p><strong className="text-[var(--pm-ink)]">Don’t retry forever.</strong> A heartbeat that doesn’t arrive is exactly what PulseMonitor is there to notice, so a few retries (like <C>curl --retry 3</C>) are enough.</p>
            </Section>

            <Section id="checklist" title="5. Checklist">
              <ul className="space-y-2">
                {[
                  'The project has a URL, and the SDK monitor is created in it',
                  'interval_seconds matches how often the code really runs',
                  'The heartbeat URL is stored as a secret (UPTIME_URL), not in the code',
                  'Success and failure are both reported, with a useful msg on failure',
                  'The heartbeat call has a timeout and can never crash or block the job',
                  'A notification channel (email, Slack, webhook) is attached to the monitor',
                  'Tested once: run the job, then check the monitor turns up in the app',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="material-symbols-outlined mt-0.5 text-[18px] text-[var(--pm-success)]">check_circle</span>
                    {item}
                  </li>
                ))}
              </ul>
            </Section>
          </div>

          <div className="mt-14 flex flex-col gap-4 rounded-2xl bg-[var(--pm-raised)] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-lg font-semibold text-[var(--pm-ink)]">Ready to add your first heartbeat?</p>
              <p className="mt-1 text-sm text-[var(--pm-body)]">Create an account, add a project and tick SDK when you create the monitor.</p>
            </div>
            <Link to="/signup" className="landing-primary-cta landing-focus inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-[var(--pm-cta-bg)] px-4 text-sm font-semibold text-[var(--pm-ink)]">Start Free Trial</Link>
          </div>
        </main>
      </div>
    </div>
  );
};

export default SdkDocsPage;
