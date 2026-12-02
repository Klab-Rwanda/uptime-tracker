import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  CircleCheck,
  Globe2,
  LayoutDashboard,
  Mail,
  Server,
  Settings,
  Users,
  Zap,
} from 'lucide-react';

const monitorRows = [
  { name: 'Public API', url: 'api.pulse.co', status: 'Operational', latency: '184 ms', uptime: '99.99%' },
  { name: 'Customer portal', url: 'app.pulse.co', status: 'Operational', latency: '226 ms', uptime: '99.98%' },
  { name: 'Checkout', url: 'checkout.pulse.co', status: 'Degraded', latency: '812 ms', uptime: '99.91%' },
];

const ProductPreview = () => (
  <div className="relative mx-auto w-full max-w-[660px]">
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-[0_24px_70px_-24px_rgba(15,23,42,0.75)]">
      <div className="flex h-11 items-center border-b border-slate-800 px-4">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
        </div>
        <div className="mx-auto mr-8 rounded-md border border-slate-800 bg-slate-900 px-16 py-1 text-[9px] text-slate-500 sm:px-24">
          app.pulsemonitor.io
        </div>
      </div>

      <div className="flex min-h-[390px]">
        <aside className="hidden w-[58px] shrink-0 flex-col items-center border-r border-slate-800 py-4 sm:flex">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-500 text-slate-950">
            <Activity size={16} strokeWidth={2.5} />
          </span>
          <div className="mt-7 space-y-3 text-slate-600">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-800 text-slate-300"><LayoutDashboard size={15} /></span>
            <span className="flex h-8 w-8 items-center justify-center"><Server size={15} /></span>
            <span className="flex h-8 w-8 items-center justify-center"><Bell size={15} /></span>
            <span className="flex h-8 w-8 items-center justify-center"><Users size={15} /></span>
          </div>
          <span className="mt-auto flex h-8 w-8 items-center justify-center text-slate-600"><Settings size={15} /></span>
        </aside>

        <div className="min-w-0 flex-1 bg-slate-950">
          <div className="flex h-14 items-center justify-between border-b border-slate-800 px-4 sm:px-5">
            <div>
              <p className="text-xs font-semibold text-slate-100">Acme production</p>
              <p className="mt-0.5 text-[9px] text-slate-500">Overview</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-md border border-slate-800 px-2.5 py-1.5 text-[9px] text-slate-400 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Live
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-[9px] font-semibold text-slate-300">AK</span>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-sm font-semibold text-white">Service overview</p>
                <p className="mt-1 text-[9px] text-slate-500">Last checked 28 seconds ago</p>
              </div>
              <span className="flex items-center gap-1 rounded-md border border-slate-800 px-2 py-1.5 text-[9px] text-slate-400">
                Last 24 hours <ChevronDown size={11} />
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Monitors', value: '24', detail: 'All reporting', color: 'text-slate-100' },
                { label: 'Operational', value: '22', detail: '91.7%', color: 'text-emerald-400' },
                { label: 'Incidents', value: '1', detail: 'Investigating', color: 'text-amber-400' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  <p className="text-[9px] text-slate-500">{stat.label}</p>
                  <p className={`mt-1.5 text-xl font-semibold ${stat.color}`}>{stat.value}</p>
                  <p className="mt-1 text-[9px] text-slate-500">{stat.detail}</p>
                </div>
              ))}
            </div>

            <div className="mt-3 overflow-hidden rounded-lg border border-slate-800">
              <div className="grid grid-cols-[1.5fr_1fr_0.8fr] border-b border-slate-800 px-3 py-2 text-[8px] uppercase tracking-wider text-slate-500 sm:grid-cols-[1.5fr_1fr_0.75fr_0.75fr]">
                <span>Monitor</span><span>Status</span><span className="hidden sm:block">Latency</span><span className="text-right">Uptime</span>
              </div>
              {monitorRows.map((monitor) => (
                <div key={monitor.name} className="grid grid-cols-[1.5fr_1fr_0.8fr] items-center border-b border-slate-800/80 px-3 py-2.5 last:border-0 sm:grid-cols-[1.5fr_1fr_0.75fr_0.75fr]">
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-medium text-slate-200">{monitor.name}</p>
                    <p className="mt-0.5 truncate text-[8px] text-slate-500">{monitor.url}</p>
                  </div>
                  <span className={`inline-flex w-fit items-center gap-1 text-[9px] ${monitor.status === 'Operational' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${monitor.status === 'Operational' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                    {monitor.status}
                  </span>
                  <span className="hidden text-[9px] text-slate-400 sm:block">{monitor.latency}</span>
                  <span className="text-right text-[9px] text-slate-300">{monitor.uptime}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const LandingPage = () => (
  <div className="min-h-screen bg-[#f7f8fa] text-slate-950">
    <header className="border-b border-slate-200 bg-white">
      <nav aria-label="Main navigation" className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5" aria-label="PulseMonitor home">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-950 text-emerald-400">
            <Activity size={17} strokeWidth={2.5} />
          </span>
          <span className="text-[15px] font-bold tracking-tight">PulseMonitor</span>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          <a href="#platform" className="text-sm text-slate-600 hover:text-slate-950">Platform</a>
          <a href="#workflow" className="text-sm text-slate-600 hover:text-slate-950">How it works</a>
          <a href="https://uptime-tracker-api.onrender.com/docs" className="text-sm text-slate-600 hover:text-slate-950">API docs</a>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/login" className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-slate-950">Sign in</Link>
          <Link to="/signup" className="inline-flex items-center gap-2 rounded-md bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
            Start monitoring <ArrowRight size={15} />
          </Link>
        </div>
      </nav>
    </header>

    <main>
      <section className="overflow-hidden border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.78fr_1.22fr] lg:px-8 lg:py-24">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Monitoring without the noise
            </div>
            <h1 className="mt-5 text-[42px] font-semibold leading-[1.06] tracking-[-0.04em] text-slate-950 sm:text-[54px] lg:text-[62px]">
              Know when it breaks.<br />Know when it returns.
            </h1>
            <p className="mt-6 max-w-lg text-[17px] leading-7 text-slate-600">
              Monitor websites and APIs from one place. See response times, uptime, and incidents without digging through separate tools.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/signup" className="inline-flex items-center justify-center gap-2 rounded-md bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800">
                Create a free account <ArrowRight size={16} />
              </Link>
              <a href="#platform" className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:border-slate-400">
                View the platform
              </a>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5"><Check size={13} className="text-emerald-600" /> Free account</span>
              <span className="flex items-center gap-1.5"><Check size={13} className="text-emerald-600" /> No credit card</span>
              <span className="flex items-center gap-1.5"><Check size={13} className="text-emerald-600" /> Set up in minutes</span>
            </div>
          </div>
          <ProductPreview />
        </div>
      </section>

      <section id="platform" className="scroll-mt-20 border-b border-slate-200 bg-[#f7f8fa] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="grid items-end gap-6 md:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">The essentials, together</p>
              <h2 className="mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-[40px]">One view of everything that keeps your service running.</h2>
            </div>
            <p className="max-w-lg text-base leading-7 text-slate-600 md:justify-self-end">PulseMonitor gives your team enough detail to investigate quickly, while keeping day-to-day status easy to understand.</p>
          </div>

          <div className="mt-12 divide-y divide-slate-200 border-y border-slate-200">
            {[
              { icon: Globe2, title: 'Monitor from every check', text: 'Run HTTP, HTTPS, TCP, and DNS checks. Give each service an owner, project, and clear status.' },
              { icon: Zap, title: 'Find performance changes', text: 'Compare response times and uptime history when a service starts behaving differently.' },
              { icon: CircleCheck, title: 'Track incidents in context', text: 'Keep acknowledgements, updates, resolution notes, and affected monitors connected to the same record.' },
            ].map(({ icon: Icon, title, text }, index) => (
              <article key={title} className="grid gap-5 py-7 md:grid-cols-[56px_0.8fr_1.2fr] md:items-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700"><Icon size={19} /></span>
                <h3 className="text-lg font-semibold text-slate-950"><span className="mr-3 text-xs font-medium text-slate-400">0{index + 1}</span>{title}</h3>
                <p className="max-w-xl text-sm leading-6 text-slate-600 md:justify-self-end">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="workflow" className="scroll-mt-20 border-b border-slate-200 bg-white py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Set up once</p>
            <h2 className="mt-4 max-w-md text-3xl font-semibold leading-tight tracking-tight sm:text-[40px]">From account to live monitor in a few minutes.</h2>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-600">Organize your workspace around real teams and services, then add a monitor for each endpoint you depend on.</p>
            <Link to="/signup" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-950">
              Start your workspace <ArrowRight size={16} />
            </Link>
          </div>

          <ol className="grid gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-3">
            {[
              { icon: Mail, title: 'Create account', text: 'Register with your work email and verify it.' },
              { icon: Users, title: 'Add your team', text: 'Create an organization and invite teammates.' },
              { icon: Server, title: 'Add a monitor', text: 'Choose an endpoint, check type, and frequency.' },
            ].map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="min-h-[210px] bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-700"><Icon size={17} /></span>
                  <span className="text-xs font-semibold text-slate-400">0{index + 1}</span>
                </div>
                <h3 className="mt-8 text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-7 px-5 py-12 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Put your services in view.</h2>
            <p className="mt-2 text-sm text-slate-400">Create a workspace and add your first monitor today.</p>
          </div>
          <Link to="/signup" className="inline-flex items-center gap-2 rounded-md bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-300">
            Create account <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>

    <footer className="bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-7 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-sm font-bold"><span className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-950 text-emerald-400"><Activity size={15} /></span>PulseMonitor</Link>
        <p className="text-xs text-slate-500">Service monitoring and incident visibility.</p>
        <div className="flex items-center gap-5 text-xs font-semibold text-slate-600">
          <Link to="/login" className="hover:text-slate-950">Sign in</Link>
          <Link to="/signup" className="hover:text-slate-950">Create account</Link>
        </div>
      </div>
    </footer>
  </div>
);

export default LandingPage;