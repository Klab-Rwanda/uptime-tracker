import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const MaterialIcon = ({ name, className = '' }: { name: string; className?: string }) => (
  <span aria-hidden="true" className={`material-symbols-outlined select-none ${className}`}>{name}</span>
);

const BrandMark = ({ compact = false }: { compact?: boolean }) => (
  <span className={`inline-flex shrink-0 items-center justify-center rounded-[8px] bg-[var(--pm-blue)] text-white shadow-[0_8px_20px_rgba(22,112,245,.22)] ${compact ? 'h-9 w-9' : 'h-10 w-10'}`}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={compact ? 'h-5 w-5' : 'h-[22px] w-[22px]'}>
      <path d="M2 12h4l3-7 4 14 3-7h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pm-blue)]">{children}</p>
);

const HeroTelemetry = () => (
  <div className="pointer-events-none absolute inset-0" aria-hidden="true">
    <article className="hero-float hero-overview-card absolute left-[9%] top-0 z-20 hidden rounded-xl border border-white bg-white/95 p-3.5 shadow-[0_20px_50px_rgba(16,16,90,.08)] backdrop-blur min-[600px]:block">
      <div className="flex items-center justify-between"><p className="text-[11px] font-semibold text-[var(--pm-ink)]">Monitor overview</p><span className="h-2 w-2 rounded-full bg-[var(--pm-green)]" /></div>
      <div className="mt-3 space-y-2"><p className="flex items-center justify-between text-[9px] text-[var(--pm-body)]"><span className="flex items-center gap-1"><MaterialIcon name="check_circle" className="text-[14px] text-[#10a978]" />site-a.com</span><span className="landing-mono">99.99%</span></p><p className="flex items-center justify-between text-[9px] text-[var(--pm-body)]"><span className="flex items-center gap-1"><MaterialIcon name="check_circle" className="text-[14px] text-[#10a978]" />site-b.com</span><span className="landing-mono">99.98%</span></p></div>
      <div className="mt-3 flex h-8 items-end gap-1">{[12, 20, 15, 27, 19, 30].map((height, index) => <span key={index} className={`chart-bar flex-1 rounded-t-sm ${index === 3 ? 'bg-[var(--pm-blue)]' : index === 5 ? 'bg-[var(--pm-green)]' : 'bg-[#dfe7f3]'}`} style={{ height: `${height}px`, animationDelay: `${index * 80}ms` }} />)}</div>
    </article>

    <article className="hero-float hero-response-card absolute left-[11%] top-[67%] z-20 rounded-xl border border-white bg-white/95 p-3.5 shadow-[0_20px_50px_rgba(16,16,90,.08)] backdrop-blur">
      <p className="text-[10px] font-semibold text-[var(--pm-ink)]">Average response time</p><p className="landing-mono mt-2 text-xl font-medium text-[var(--pm-blue)]">184 ms</p>
      <svg viewBox="0 0 180 46" fill="none" className="mt-2 h-10 w-full"><path d="M2 35C19 34 21 18 37 24s19 9 34 3 19-18 34-13 17 16 31 8 25-9 42-17" stroke="#1670F5" strokeWidth="2.5" strokeLinecap="round" className="chart-line" /><circle cx="105" cy="15" r="3" fill="white" stroke="#1670F5" strokeWidth="2" /></svg>
      <div className="mt-1 flex gap-3 text-[8px] text-[var(--pm-body)]"><span>● 1 min</span><span className="text-[#82aef8]">● 5 min</span><span className="text-[#b8cef4]">● 15 min</span></div>
    </article>

    <article className="hero-float hero-load-card absolute right-0 top-[52%] z-20 rounded-xl border border-white bg-white/95 p-3.5 shadow-[0_20px_50px_rgba(16,16,90,.08)] backdrop-blur">
      <p className="text-[10px] font-semibold text-[var(--pm-ink)]">Average check load</p><p className="landing-mono mt-2 text-xl font-medium text-[#119b75]">11.9k</p>
      <svg viewBox="0 0 140 42" fill="none" className="mt-2 h-9 w-full"><path d="m2 32 14-9 13 5 13-17 12 13 13-4 13 10 13-20 13 8 12-12 12 2 13-7v38H2V32Z" fill="#10D69A" fillOpacity=".14" /><path d="m2 32 14-9 13 5 13-17 12 13 13-4 13 10 13-20 13 8 12-12 12 2 13-7" stroke="#10a978" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="chart-line" /></svg>
    </article>

    <span className="hero-icon-float hero-icon-globe absolute left-[4%] top-[44%] z-30 hidden h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--pm-blue)] text-white shadow-[0_12px_26px_rgba(22,112,245,.25)]"><MaterialIcon name="public" /></span>
    <span className="hero-icon-float hero-icon-shield absolute right-[17%] top-[18%] z-30 hidden h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--pm-green)] text-white shadow-[0_12px_26px_rgba(16,214,154,.22)]"><MaterialIcon name="verified_user" /></span>
    <span className="hero-icon-float hero-icon-dashboard absolute left-[68%] top-[91%] z-30 hidden h-10 w-10 items-center justify-center rounded-[14px] bg-[#dce9ff] text-[var(--pm-blue)] shadow-[0_12px_26px_rgba(22,112,245,.18)]"><MaterialIcon name="space_dashboard" /></span>
  </div>
);

const FeatureRow = ({ icon, index, title, text }: { icon: string; index: string; title: string; text: string }) => (
  <article className="scroll-reveal grid gap-4 border-t border-[#e5eaf4] py-7 last:border-b md:grid-cols-[48px_38px_.8fr_1.2fr] md:items-center md:gap-5">
    <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#e7efff] text-[var(--pm-blue)]"><MaterialIcon name={icon} className="text-[23px]" /></span><span className="landing-mono text-xs text-[var(--pm-body)]">{index}</span><h3 className="text-lg font-semibold text-[var(--pm-ink)]">{title}</h3><p className="text-sm leading-6 text-[var(--pm-body)] md:justify-self-end">{text}</p>
  </article>
);

const PlanCard = ({ name, audience, description, features, featured = false }: { name: string; audience: string; description: string; features: string[]; featured?: boolean }) => (
  <article className={`scroll-reveal flex flex-col rounded-xl bg-white p-6 ${featured ? 'border-2 border-[var(--pm-blue)] shadow-[0_24px_60px_-12px_rgba(22,112,245,.16)]' : 'border border-[#e5eaf4] shadow-[0_20px_50px_rgba(16,16,90,.06)]'}`}>
    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--pm-blue)]">{audience}</p><h3 className="mt-3 text-2xl font-bold text-[var(--pm-ink)]">{name}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-[var(--pm-body)]">{description}</p>
    <ul className="mt-6 flex-1 space-y-3 border-t border-[#e5eaf4] pt-5">{features.map((feature) => <li key={feature} className="flex items-start gap-2.5 text-sm text-[var(--pm-body)]"><MaterialIcon name="check_circle" className="mt-0.5 text-[18px] text-[#10a978]" />{feature}</li>)}</ul>
    <Link to="/signup" className={`landing-focus mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5 ${featured ? 'bg-[var(--pm-ink)] text-white' : 'border border-[#d7deeb] text-[var(--pm-ink)]'}`}>Get started <MaterialIcon name="arrow_forward" className="text-[18px]" /></Link>
  </article>
);

export const LandingPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const originalScrollBehavior = root.style.scrollBehavior;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) root.style.scrollBehavior = 'smooth';
    const page = document.querySelector('.landing-page');
    if (!page || reducedMotion || !('IntersectionObserver' in window)) {
      page?.querySelectorAll('.scroll-reveal').forEach((element) => element.classList.add('is-visible'));
      return () => { root.style.scrollBehavior = originalScrollBehavior; };
    }
    page.classList.add('motion-ready');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    page.querySelectorAll('.scroll-reveal').forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      page.classList.remove('motion-ready');
      root.style.scrollBehavior = originalScrollBehavior;
    };
  }, []);

  const handleEmailSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate('/signup', { state: { email: email.trim() } });
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div className="landing-page min-h-screen overflow-x-clip bg-white text-[var(--pm-ink)]">
      <header className="landing-hero-bg min-h-screen relative isolate">
        <nav aria-label="Main navigation" className="relative z-40 mx-auto flex h-20 max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-0">
          <Link to="/" className="landing-focus inline-flex shrink-0 items-center gap-2.5 rounded-md" aria-label="PulseMonitor home"><BrandMark /><span className="text-base font-bold tracking-tight text-[var(--pm-ink)]">PulseMonitor</span></Link>
          <div className="hidden items-center gap-7 lg:flex">
            <a href="#platform" className="landing-focus rounded text-sm font-semibold text-[var(--pm-ink)]">Platform</a><a href="#features" className="landing-focus rounded text-sm text-[var(--pm-body)] hover:text-[var(--pm-ink)]">Features</a><a href="#tutorial" className="landing-focus rounded text-sm text-[var(--pm-body)] hover:text-[var(--pm-ink)]">How it works</a><a href="#pricing" className="landing-focus rounded text-sm text-[var(--pm-body)] hover:text-[var(--pm-ink)]">Pricing</a>
          </div>
          <div className="hidden shrink-0 items-center gap-3 sm:flex"><Link to="/login" className="landing-focus rounded px-3 py-2 text-sm font-semibold text-[var(--pm-ink)] hover:text-[var(--pm-blue)]">Sign in</Link><Link to="/signup" className="landing-focus rounded-lg bg-[#dce9ff] px-4 py-2.5 text-sm font-semibold text-[var(--pm-ink)] transition-transform duration-200 hover:-translate-y-0.5">Start Free Trial</Link></div>
          <div className="flex items-center gap-2 sm:hidden"><Link to="/login" className="landing-focus rounded px-2 py-2 text-sm font-semibold text-[var(--pm-ink)]">Sign in</Link><button type="button" aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)} className="landing-focus flex h-10 w-10 items-center justify-center rounded-lg border border-[#d7deeb] bg-white/80 text-[var(--pm-ink)]"><MaterialIcon name={mobileMenuOpen ? 'close' : 'menu'} /></button></div>
        </nav>
        {mobileMenuOpen && <div className="absolute inset-x-4 top-[72px] z-50 rounded-xl border border-[#e5eaf4] bg-white p-3 shadow-[0_20px_50px_rgba(16,16,90,.1)] sm:hidden"><div className="grid gap-1"><a onClick={closeMenu} href="#platform" className="landing-focus rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--pm-ink)]">Platform</a><a onClick={closeMenu} href="#features" className="landing-focus rounded-lg px-3 py-2.5 text-sm text-[var(--pm-body)]">Features</a><a onClick={closeMenu} href="#tutorial" className="landing-focus rounded-lg px-3 py-2.5 text-sm text-[var(--pm-body)]">How it works</a><a onClick={closeMenu} href="#pricing" className="landing-focus rounded-lg px-3 py-2.5 text-sm text-[var(--pm-body)]">Pricing</a><Link onClick={closeMenu} to="/signup" className="landing-focus mt-1 rounded-lg bg-[#dce9ff] px-3 py-2.5 text-center text-sm font-semibold text-[var(--pm-ink)]">Start Free Trial</Link></div></div>}

        <section aria-labelledby="hero-heading" className="hero-layout mx-auto grid min-h-[510px] max-w-[1120px] items-center gap-10 px-5 pb-10 pt-7 sm:px-6 sm:pb-12 lg:gap-4 lg:px-0 lg:pb-7 lg:pt-2">
          <div className="relative z-10 max-w-[560px]">
            <h1 id="hero-heading" className="hero-enter mt-5 text-[34px] font-bold leading-[1.2] tracking-[-0.035em] text-[var(--pm-ink)] sm:text-[42px] lg:text-[48px]" style={{ animationDelay: '80ms' }}>
              <span className="block">Monitor websites</span><span className="block">&amp; APIs <span className="inline-flex h-9 w-9 -translate-y-0.5 items-center justify-center rounded-full bg-[#e2ecff] align-middle text-[var(--pm-blue)] sm:h-10 sm:w-10"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5"><path d="M2 12h4l3-7 4 14 3-7h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span></span><span className="block">all in one place</span>
            </h1>
            <p className="hero-enter mt-4 max-w-[480px] text-pretty text-base leading-7 text-[var(--pm-body)]" style={{ animationDelay: '160ms' }}>Monitor websites and APIs from one place. See response times, uptime, and incidents without digging through separate tools.</p>
            <form onSubmit={handleEmailSubmit} className="hero-enter mt-6 flex max-w-[470px] flex-col items-stretch rounded-xl border border-white bg-white p-1.5 shadow-[0_20px_50px_rgba(16,16,90,.08)] sm:flex-row sm:items-center" style={{ animationDelay: '240ms' }}>
              <label htmlFor="landing-email" className="sr-only">Enter your email</label><input id="landing-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email" className="landing-focus min-w-0 flex-1 rounded-lg border-0 bg-transparent px-3 py-3 text-sm text-[var(--pm-ink)] outline-none placeholder:text-[#9299ad]" />
              <button type="submit" className="landing-focus w-full shrink-0 rounded-lg bg-[var(--pm-ink)] px-4 py-3 text-xs font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 sm:w-auto sm:px-5 sm:text-sm">Start Free Trial</button>
            </form>
            <a href="#tools" className="hero-enter landing-focus mt-6 inline-flex items-center gap-2 rounded text-sm font-medium text-[var(--pm-body)] hover:text-[var(--pm-blue)]" style={{ animationDelay: '320ms' }}><span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#d9dfeb] bg-white text-[var(--pm-ink)]"><MaterialIcon name="south" className="text-[15px]" /></span>Discover more</a>
          </div>

          <div className="hero-art relative mx-auto w-full max-w-[520px] lg:mx-0">
            <div className="hero-art-circle absolute z-0 rounded-full" />
            <img src="/hero-cutout.webp" width={1000} height={868} alt="Smiling man in glasses working on a laptop" className="hero-cutout absolute z-10 h-auto max-w-none" />
            <HeroTelemetry />
          </div>
        </section>
      </header>

      <section id="tools" aria-label="Tools and check types supported by PulseMonitor" className="scroll-reveal border-y border-[#e7ebf3] bg-white px-5 py-6 sm:px-6 lg:py-7">
        <div className="mx-auto max-w-[1120px]"><p className="text-center text-3xl font-bold tracking-wide text-[var(--pm-body)]">Works with the tools you use</p><div className="mx-auto mt-4 grid max-w-4xl grid-cols-3 items-center gap-3 text-center font-extrabold sm:grid-cols-6 sm:gap-6">{['HTTP', 'HTTPS', 'DNS', 'TCP', 'API', 'SDK'].map((tool, index) => <span key={tool} className={`text-sm font-semibold tracking-[.08em] ${index % 2 === 0 ? 'text-[#687493]' : 'text-[#9099ac]'}`}>{tool}</span>)}</div></div>
      </section>

      <main>
        <section id="features" className="scroll-mt-20 px-5 py-20 sm:px-6 lg:px-0 lg:py-24">
          <div className="mx-auto max-w-[1120px]">
            <div className="scroll-reveal grid items-end gap-6 md:grid-cols-12"><div className="md:col-span-7"><Eyebrow>The essentials, together</Eyebrow><h2 className="mt-4 max-w-xl text-[30px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[38px]">One view of everything that keeps your service running.</h2></div><p className="max-w-lg text-pretty text-[15px] leading-7 text-[var(--pm-body)] md:col-span-5 md:justify-self-end">PulseMonitor gives your team enough detail to investigate quickly, while keeping day-to-day status easy to understand.</p></div>
            <div className="mt-10"><FeatureRow icon="public" index="01" title="Monitor from every check" text="Run HTTP, HTTPS, TCP, and DNS checks. Give each service an owner, project, and clear status." /><FeatureRow icon="query_stats" index="02" title="Find performance changes" text="Compare response times and uptime history when a service starts behaving differently." /><FeatureRow icon="task_alt" index="03" title="Track incidents in context" text="Keep acknowledgements, updates, resolution notes, and affected monitors connected to the same record." /></div>
          </div>
        </section>

        <section id="platform" aria-labelledby="platform-heading" className="scroll-mt-20 bg-[#f8faff] px-5 py-20 sm:px-6 lg:px-0 lg:py-24">
          <div className="mx-auto max-w-[1120px]">
            <div className="scroll-reveal max-w-2xl"><Eyebrow>For the people behind the service</Eyebrow><h2 id="platform-heading" className="mt-4 text-[30px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[38px]">Less time checking. More time building.</h2><p className="mt-4 text-pretty text-[15px] leading-7 text-[var(--pm-body)]">Keep your team focused on the work that matters, with a clear picture when something changes.</p></div>
            <div className="mt-8 grid gap-5 md:grid-cols-3">{[
              { image: 'photo-1519389950473-47ba0277781c', alt: 'A team working together around a table', label: 'Shared visibility', caption: 'Give everyone the same view of service health.' },
              { image: 'photo-1558494949-ef010cbdcc31', alt: 'Rows of servers in a data center', label: 'Reliable infrastructure', caption: 'Keep an eye on the services your work depends on.' },
              { image: 'photo-1498050108023-c5249f4df085', alt: 'Developer working at a laptop', label: 'Time for the real work', caption: 'Spend less of the day refreshing status pages.' },
            ].map(({ image, alt, label, caption }) => <article key={label} className="scroll-reveal overflow-hidden rounded-xl border border-[#e5eaf4] bg-white shadow-[0_20px_50px_rgba(16,16,90,.08)] transition-transform duration-200 hover:-translate-y-0.5"><img src={`https://images.unsplash.com/${image}?auto=format&fit=crop&w=900&q=80`} alt={alt} loading="lazy" decoding="async" className="h-52 w-full object-cover" /><div className="p-5"><h3 className="text-base font-semibold text-[var(--pm-ink)]">{label}</h3><p className="mt-1.5 text-sm leading-6 text-[var(--pm-body)]">{caption}</p></div></article>)}</div>
          </div>
        </section>

        <section id="tutorial" className="scroll-mt-20 px-5 py-20 sm:px-6 lg:px-0 lg:py-24">
          <div className="mx-auto max-w-[1120px]"><header className="scroll-reveal max-w-3xl border-b border-[#e5eaf4] pb-8"><Eyebrow>Project tutorial</Eyebrow><h2 className="mt-4 text-[30px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[38px]">A practical guide to monitoring services with PulseMonitor</h2><p className="mt-4 text-pretty text-[15px] leading-7 text-[var(--pm-body)]">PulseMonitor brings your service checks, uptime information, and incident records into one workspace. Here is how to get started and use it day to day.</p></header>
            <div className="grid gap-8 border-b border-[#e5eaf4] py-8 md:grid-cols-3">{[
              { number: '1', title: 'Create a workspace for your team', text: 'Create an account, verify your email, and set up an organization. Projects help group related services, so the important monitors are easier to find as your workspace grows.' },
              { number: '2', title: 'Add the services you want to watch', text: 'Add a monitor for a website or API endpoint and choose the check details available in the workspace. The overview brings monitor status and recent service activity together.' },
              { number: '3', title: 'Follow up when something changes', text: 'When a monitor needs attention, use the incident view to follow its status and updates. Logs and notifications help your team keep relevant operational context close by.' },
            ].map(({ number, title, text }, index) => <article key={number} className="scroll-reveal"><span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${index === 0 ? 'bg-[#e8fcf5] text-[#119b75]' : index === 1 ? 'bg-[#e7efff] text-[var(--pm-blue)]' : 'bg-[#e5e8ff] text-[var(--pm-ink)]'}`}>{number}</span><h3 className="mt-5 text-lg font-semibold text-[var(--pm-ink)]">{title}</h3><p className="mt-2 text-sm leading-7 text-[var(--pm-body)]">{text}</p></article>)}</div>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-20 bg-[linear-gradient(180deg,#edf4ff_0%,#fff_80%)] px-5 py-20 sm:px-6 lg:px-0 lg:py-24">
          <div className="mx-auto max-w-[1120px]"><div className="scroll-reveal mx-auto max-w-2xl text-center"><Eyebrow>Pricing</Eyebrow><h2 className="mt-4 text-[30px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[38px]">Find the right fit for your team.</h2><p className="mt-4 text-pretty text-[15px] leading-7 text-[var(--pm-body)]">Plan details are still being finalized. Create an account to get started and talk with us about what your team needs.</p></div>
            <div className="mt-10 grid items-stretch gap-5 md:grid-cols-3"><PlanCard name="Starter" audience="For an individual project" description="Keep an eye on the endpoints you depend on day to day." features={['Monitor websites and APIs', 'Review uptime and response times', 'Track service incidents']} /><PlanCard name="Team" audience="For teams working together" description="Give teammates shared context when service health changes." features={['Organize services into projects', 'Share incident updates', 'Manage team access']} featured /><PlanCard name="Business" audience="For multiple services and teams" description="Bring service health and operational work into one workspace." features={['Group work by organization', 'Review monitors and incidents together', 'Configure notifications']} /></div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e5eaf4] bg-[#f8faff] px-5 py-12 sm:px-6 lg:px-0">
        <div className="mx-auto max-w-[1120px]"><div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12"><div className="lg:col-span-5"><Link to="/" className="landing-focus inline-flex items-center gap-2.5 rounded-md"><BrandMark compact /><span className="text-base font-bold text-[var(--pm-ink)]">PulseMonitor</span></Link><p className="mt-4 max-w-xs text-sm leading-6 text-[var(--pm-body)]">Service monitoring and incident visibility for teams that want to know when things change.</p></div><div className="lg:col-span-3"><h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--pm-ink)]">Product</h2><ul className="mt-4 space-y-3 text-sm text-[var(--pm-body)]"><li><a href="#platform" className="landing-focus rounded hover:text-[var(--pm-blue)]">Platform</a></li><li><a href="#tutorial" className="landing-focus rounded hover:text-[var(--pm-blue)]">How it works</a></li><li><a href="#pricing" className="landing-focus rounded hover:text-[var(--pm-blue)]">Pricing</a></li></ul></div><div className="lg:col-span-4"><h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--pm-ink)]">Resources</h2><ul className="mt-4 space-y-3 text-sm text-[var(--pm-body)]"><li><a href="#tutorial" className="landing-focus rounded hover:text-[var(--pm-blue)]">Project tutorial</a></li><li><a href="https://github.com/Klab-Rwanda/uptime-tracker" className="landing-focus rounded hover:text-[var(--pm-blue)]">Source code</a></li><li><a href="https://github.com/Klab-Rwanda/uptime-tracker/blob/main/README.md" className="landing-focus rounded hover:text-[var(--pm-blue)]">Project README</a></li></ul></div></div><div className="mt-10 border-t border-[#e5eaf4] pt-6 text-xs text-[var(--pm-body)]"><p>© {new Date().getFullYear()} PulseMonitor. Service monitoring and incident visibility.</p></div></div>
      </footer>
    </div>
  );
};

export default LandingPage;
