import type { ReactNode } from 'react';
import { Activity, ArrowUpRight, Check, Globe2, LineChart, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';

const BENEFITS = [
  { icon: Globe2, text: 'Check websites and APIs from one workspace.' },
  { icon: LineChart, text: 'Review uptime and response history at a glance.' },
  { icon: ShieldCheck, text: 'Keep incidents and notifications connected.' },
];

const MonitoringPreview = () => (
  <div className="auth-preview" role="img" aria-label="Illustrative PulseMonitor preview showing sample service checks and response trends">
    <div className="auth-preview-top">
      <div className="auth-preview-dots" aria-hidden="true"><i /><i /><i /></div>
      <span>Illustrative preview</span>
      <span className="auth-preview-live"><i /> Live</span>
    </div>
    <div className="auth-preview-body">
      <div className="auth-preview-heading"><div><span>WORKSPACE OVERVIEW</span><strong>Service health</strong></div><span className="auth-preview-range">Last 24 hours</span></div>
      <div className="auth-preview-service"><span className="auth-preview-check"><Check size={13} /></span><span><strong>API gateway</strong><small>HTTP · api.example.test</small></span><b>Operational</b></div>
      <div className="auth-preview-service"><span className="auth-preview-check"><Check size={13} /></span><span><strong>Web application</strong><small>HTTPS · app.example.test</small></span><b>Operational</b></div>
      <div className="auth-preview-chart" aria-hidden="true">
        <div className="auth-preview-chart-label"><span>Response trend</span><span>Illustrative data</span></div>
        <svg viewBox="0 0 420 82" preserveAspectRatio="none"><path className="auth-preview-grid" d="M0 18H420M0 42H420M0 66H420" /><path className="auth-preview-line" d="M0 56 C24 54 28 34 54 38 S88 59 112 48 S149 20 173 30 S208 48 232 36 S266 22 289 30 S324 50 349 35 S390 22 420 16" /></svg>
        <div className="auth-preview-axis"><span>09:00</span><span>12:00</span><span>15:00</span><span>Now</span></div>
      </div>
    </div>
  </div>
);

export const AuthLayout = ({ children, footer }: { children: ReactNode; footer?: ReactNode }) => (
  <div className="auth-page min-h-screen lg:grid lg:grid-cols-2">
    <section className="auth-left flex min-h-screen items-center justify-center px-5 py-8 sm:px-8 lg:px-10 xl:px-14">
      <div className="w-full max-w-[420px]">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="auth-brand inline-flex items-center gap-2.5 rounded-xl" aria-label="PulseMonitor home">
            <span className="auth-brand-mark"><Activity size={20} strokeWidth={2.25} /></span>
            <span>PulseMonitor</span>
          </Link>
          <ThemeToggle className="auth-theme-toggle" />
        </div>
        <main className="auth-card">{children}</main>
        {footer && <footer className="auth-footer">{footer}</footer>}
      </div>
    </section>

    <aside className="auth-aside hidden min-h-screen items-center justify-center px-10 py-12 lg:flex xl:px-14">
      <div className="auth-aside-content relative z-10 w-full max-w-[540px]">
        <div className="auth-aside-kicker"><span className="auth-aside-kicker-dot" />Monitoring, made clear</div>
        <h2>Know when your services need attention.</h2>
        <p className="auth-aside-copy">PulseMonitor brings service health, response trends, and incidents together in one place.</p>
        <ul className="auth-benefits">
          {BENEFITS.map(({ icon: Icon, text }) => <li key={text}><span><Icon size={17} strokeWidth={1.8} /></span>{text}</li>)}
        </ul>
        <MonitoringPreview />
        <div className="auth-aside-footnote"><span>PulseMonitor</span><span>Service monitoring for your team <ArrowUpRight size={13} /></span></div>
      </div>
      <div className="auth-orb auth-orb-one" aria-hidden="true" />
      <div className="auth-orb auth-orb-two" aria-hidden="true" />
    </aside>
  </div>
);
