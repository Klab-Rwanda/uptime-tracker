import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../../../components/ui/Logo';
import { CountUp } from '../../../components/ui/CountUp';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';
import { LandingFaq } from '../../landing/LandingFaq';

const MaterialIcon = ({ name, className = '' }: { name: string; className?: string }) => (
  <span aria-hidden="true" className={`material-symbols-outlined select-none ${className}`}>{name}</span>
);

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pm-blue)]">{children}</p>
);

const HeroTelemetry = () => (
  <div className="pointer-events-none absolute inset-0" aria-hidden="true">
    <article className="hero-float hero-overview-card absolute left-[4%] top-0 z-20 hidden rounded-xl border border-white bg-white/95 p-3.5 shadow-[0_20px_50px_rgba(16,16,90,.08)] backdrop-blur min-[600px]:block">
      <div className="flex items-center justify-between"><p className="text-[11px] font-semibold text-[var(--pm-ink)]">Monitor overview</p><span className="h-2 w-2 rounded-full bg-[var(--pm-green)]" /></div>
      <div className="mt-3 space-y-2"><p className="flex items-center justify-between text-[9px] text-[var(--pm-body)]"><span className="flex items-center gap-1"><MaterialIcon name="check_circle" className="text-[14px] text-[var(--pm-success)]" />site-a.com</span><span className="landing-mono text-[var(--pm-success)]">99.99%</span></p><p className="flex items-center justify-between text-[9px] text-[var(--pm-body)]"><span className="flex items-center gap-1"><MaterialIcon name="check_circle" className="text-[14px] text-[var(--pm-success)]" />site-b.com</span><span className="landing-mono text-[var(--pm-success)]">99.98%</span></p></div>
      <div className="mt-3 flex h-8 items-end gap-1">{[12, 20, 15, 27, 19, 30].map((height, index) => <span key={index} className={`chart-bar flex-1 rounded-t-sm ${index === 3 ? 'bg-[var(--pm-accent)]' : index === 5 ? 'bg-[var(--pm-chart-success)]' : 'bg-[var(--pm-chart-muted)]'}`} style={{ height: `${height}px`, animationDelay: `${index * 80}ms` }} />)}</div>
    </article>

    <article className="hero-float hero-response-card absolute left-[11%] top-[67%] z-20 rounded-xl border border-white bg-white/95 p-3.5 shadow-[0_20px_50px_rgba(16,16,90,.08)] backdrop-blur">
      <p className="text-[10px] font-semibold text-[var(--pm-ink)]">Average response time</p><p className="landing-mono mt-2 text-xl font-medium text-[var(--pm-blue)]"><CountUp value={184} /> ms</p>
      <svg viewBox="0 0 180 46" fill="none" className="mt-2 h-10 w-full"><path d="M2 35C19 34 21 18 37 24s19 9 34 3 19-18 34-13 17 16 31 8 25-9 42-17" stroke="var(--pm-accent)" strokeWidth="2.5" strokeLinecap="round" className="chart-line" /><circle cx="105" cy="15" r="3" fill="white" stroke="var(--pm-accent)" strokeWidth="2" /></svg>
      <div className="mt-1 flex gap-3 text-[8px] text-[var(--pm-body)]"><span>● 1 min</span><span className="text-[var(--pm-accent-muted)]">● 5 min</span><span className="text-[var(--pm-accent-muted)]">● 15 min</span></div>
    </article>

    <article className="hero-float hero-load-card absolute -right-[10%] top-[62%] z-20 rounded-xl border border-white bg-white/95 p-3.5 shadow-[0_20px_50px_rgba(16,16,90,.08)] backdrop-blur">
      <p className="text-[10px] font-semibold text-[var(--pm-ink)]">Average check load</p><p className="landing-mono mt-2 text-xl font-medium text-[var(--pm-chart-line)]"><CountUp value={11.9} decimals={1} />k</p>
      <svg viewBox="0 0 140 42" fill="none" className="mt-2 h-9 w-full"><path d="m2 32 14-9 13 5 13-17 12 13 13-4 13 10 13-20 13 8 12-12 12 2 13-7v38H2V32Z" fill="var(--pm-chart-line)" fillOpacity=".14" /><path d="m2 32 14-9 13 5 13-17 12 13 13-4 13 10 13-20 13 8 12-12 12 2 13-7" stroke="var(--pm-chart-line)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="chart-line" /></svg>
    </article>

    <span className="hero-icon-float hero-icon-globe absolute left-[16%] top-[44%] z-30 hidden h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--pm-accent)] text-white shadow-[0_12px_26px_rgba(22,112,245,.25)]"><MaterialIcon name="public" /></span>
    <span className="hero-icon-float hero-icon-shield absolute right-[17%] top-[18%] z-30 hidden h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--pm-success)] text-white shadow-[0_12px_26px_rgba(16,214,154,.22)]"><MaterialIcon name="verified_user" /></span>
    <span className="hero-icon-float hero-icon-dashboard absolute left-[68%] top-[82%] z-30 hidden h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--pm-icon-tint)] text-[var(--pm-blue)] shadow-[0_12px_26px_rgba(22,112,245,.18)]"><MaterialIcon name="space_dashboard" /></span>
  </div>
);

const FeatureRow = ({ icon, index, title, text, order }: { icon: string; index: string; title: string; text: string; order: number }) => (
  <article className="landing-feature-card scroll-reveal grid h-full min-h-[142px] grid-cols-1 gap-4 rounded-2xl border border-[var(--pm-line)] bg-white p-5 shadow-[0_12px_32px_rgba(16,16,90,.035)] sm:min-h-[132px] sm:grid-cols-[88px_minmax(0,1fr)] sm:items-center sm:gap-6 sm:px-6" style={{ '--reveal-delay': `${order * 90}ms` } as React.CSSProperties}>
    <div className="flex items-center gap-3 sm:flex-row sm:justify-center sm:gap-2">
      <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--pm-feature-tint)] text-[var(--pm-blue)]"><MaterialIcon name={icon} className="text-[23px]" /></span>
      <span className="landing-mono text-xs font-semibold text-[var(--pm-body)]">{index}</span>
    </div>
    <div className="min-w-0"><h3 className="text-lg font-semibold text-[var(--pm-ink)]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-[var(--pm-body)]">{text}</p></div>
  </article>
);

const PlanCard = ({ name, audience, description, features, featured = false, order = 0 }: { name: string; audience: string; description: string; features: string[]; featured?: boolean; order?: number }) => (
  <article className={`plan-card scroll-reveal flex h-full flex-col rounded-xl bg-white p-6 ${featured ? 'plan-card-featured border-2 border-[var(--pm-blue)] shadow-[0_24px_60px_-12px_rgba(22,112,245,.16)]' : 'border border-[var(--pm-border)] shadow-[0_20px_50px_rgba(16,16,90,.06)]'}`} style={{ '--reveal-delay': `${order * 90}ms` } as React.CSSProperties}>
    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--pm-blue)]">{audience}</p><h3 className="mt-3 text-2xl font-bold text-[var(--pm-ink)]">{name}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-[var(--pm-body)]">{description}</p>
    <ul className="mt-6 flex-1 space-y-3 border-t border-[var(--pm-border)] pt-5">{features.map((feature) => <li key={feature} className="flex items-start gap-2.5 text-sm text-[var(--pm-body)]"><MaterialIcon name="check_circle" className="mt-0.5 text-[18px] text-[var(--pm-success)]" />{feature}</li>)}</ul>
    <Link to="/signup" className={`plan-card-link landing-focus mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${featured ? 'plan-card-link-featured bg-[var(--pm-ink)] text-white' : 'plan-card-link-secondary border border-[var(--pm-border)] text-[var(--pm-ink)]'}`}>Get started <MaterialIcon name="arrow_forward" className="plan-card-arrow text-[18px]" /></Link>
  </article>
);

export const LandingPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const [arrivalSection, setArrivalSection] = useState('');
  const arrivalTimer = useRef<number | null>(null);
  const closeMenu = () => setMobileMenuOpen(false);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 16);
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileMenuOpen(false); };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.landing-page main section[id]'));
    if (!('IntersectionObserver' in window) || sections.length === 0) return;
    const observer = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (current) setActiveSection((current.target as HTMLElement).id);
    }, { rootMargin: '-24% 0px -62% 0px', threshold: 0 });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => {
    if (arrivalTimer.current !== null) window.clearTimeout(arrivalTimer.current);
  }, []);

  const navigateToSection = (event: MouseEvent<HTMLAnchorElement>) => {
    const targetId = event.currentTarget.hash.slice(1);
    const target = document.getElementById(targetId);
    if (!target) return;
    event.preventDefault();
    closeMenu();
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    setArrivalSection(targetId);
    if (arrivalTimer.current !== null) window.clearTimeout(arrivalTimer.current);
    arrivalTimer.current = window.setTimeout(() => setArrivalSection(''), 800);
  };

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

  return (
    <div className="landing-page min-h-screen overflow-x-clip bg-white text-[var(--pm-ink)]">
        <nav aria-label="Main navigation" className={`landing-nav sticky top-0 z-50 mx-auto flex h-20 max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-0 ${navScrolled ? 'is-scrolled' : ''}`}>
          <Link to="/" className="landing-focus inline-flex shrink-0 rounded-md" aria-label="PulseMonitor home"><Logo nameClassName="max-[360px]:hidden text-base text-[var(--pm-ink)]" /></Link>
          <div className="hidden items-center gap-7 lg:flex">
            {[
              ['platform', 'Platform'], ['features', 'Features'], ['tutorial', 'How it works'], ['pricing', 'Pricing'], ['faq', 'FAQ'],
            ].map(([id, label]) => <a key={id} href={`#${id}`} onClick={navigateToSection} aria-current={activeSection === id ? 'location' : undefined} className={`landing-nav-link landing-focus rounded text-sm ${activeSection === id ? 'is-active font-semibold text-[var(--pm-ink)]' : 'text-[var(--pm-body)] hover:text-[var(--pm-ink)]'}`}>{label}</a>)}
          </div>
          <div className="hidden shrink-0 items-center gap-2.5 lg:flex"><Link to="/login" className="landing-focus rounded px-3 py-2 text-sm font-semibold text-[var(--pm-ink)] hover:text-[var(--pm-accent-text)]">Sign in</Link><Link to="/signup" className="landing-primary-cta landing-secondary-action landing-focus min-h-11 rounded-lg bg-[var(--pm-cta-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--pm-ink)]">Start Free Trial</Link><ThemeToggle /></div>
          <div className="flex items-center gap-2 sm:hidden"><button type="button" aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'} aria-controls="landing-mobile-menu" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)} className="landing-focus flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--pm-border)] bg-[var(--pm-surface)] text-[var(--pm-ink)]"><MaterialIcon name={mobileMenuOpen ? 'close' : 'menu'} /></button></div>
          <div className="hidden items-center gap-2.5 sm:flex lg:hidden"><Link to="/login" className="landing-focus rounded px-3 py-2 text-sm font-semibold text-[var(--pm-ink)] hover:text-[var(--pm-accent-text)]">Sign in</Link><Link to="/signup" className="landing-primary-cta landing-secondary-action landing-focus min-h-11 rounded-lg bg-[var(--pm-cta-bg)] px-3 py-2.5 text-sm font-semibold text-[var(--pm-ink)]">Start Free Trial</Link><ThemeToggle /></div>
        </nav>
      <header className="landing-hero-bg relative isolate">
        {mobileMenuOpen && <div id="landing-mobile-menu" className="landing-mobile-menu fixed inset-x-4 top-20 z-[60] rounded-xl border border-[var(--pm-border)] bg-white p-3 shadow-[0_20px_50px_var(--pm-shadow-color)] sm:hidden"><div className="grid gap-1">{[
          ['platform', 'Platform'], ['features', 'Features'], ['tutorial', 'How it works'], ['pricing', 'Pricing'], ['faq', 'FAQ'],
        ].map(([id, label]) => <a key={id} onClick={navigateToSection} href={`#${id}`} aria-current={activeSection === id ? 'location' : undefined} className={`landing-focus rounded-lg px-3 py-2.5 text-sm ${activeSection === id ? 'is-active font-semibold text-[var(--pm-ink)]' : 'text-[var(--pm-body)]'}`}>{label}</a>)}<div className="landing-mobile-actions mt-2 flex items-center justify-start gap-2 border-t border-[var(--pm-border)] px-2 pt-3"><Link onClick={closeMenu} to="/login" className="landing-focus inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded px-2 text-sm font-semibold text-[var(--pm-ink)]">Sign in</Link><Link onClick={closeMenu} to="/signup" className="landing-primary-cta landing-secondary-action landing-focus inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[var(--pm-cta-bg)] px-3 text-sm font-semibold text-[var(--pm-ink)]">Start Free Trial</Link><ThemeToggle /></div></div></div>}

        <section aria-labelledby="hero-heading" tabIndex={-1} className="hero-layout mx-auto grid min-h-[calc(100svh-80px)] max-w-[1120px] items-center gap-10 px-5 py-7 sm:px-6 sm:py-8 lg:gap-4 lg:px-0">
          <div className="relative z-10 max-w-[560px]">
            <h1 id="hero-heading" className="hero-enter mt-5 text-[34px] font-bold leading-[1.2] tracking-[-0.035em] text-[var(--pm-ink)] sm:text-[42px] lg:text-[48px]" style={{ animationDelay: '80ms' }}>
              <span className="block">Monitor websites</span><span className="block">&amp; APIs <span className="inline-flex h-9 w-9 -translate-y-0.5 items-center justify-center rounded-full bg-[var(--pm-heading-tint)] align-middle text-[var(--pm-blue)] sm:h-10 sm:w-10"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5"><path d="M2 12h4l3-7 4 14 3-7h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span></span><span className="block">all in one place</span>
            </h1>
            <p className="hero-enter mt-4 max-w-[480px] text-pretty text-base leading-7 text-[var(--pm-body)]" style={{ animationDelay: '160ms' }}>Monitor websites and APIs from one place. See response times, uptime, and incidents without digging through separate tools.</p>
            <form onSubmit={handleEmailSubmit} className="landing-email-form hero-enter mt-6 flex max-w-[470px] flex-col items-stretch rounded-xl border border-white bg-white p-1.5 shadow-[0_20px_50px_rgba(16,16,90,.08)] sm:flex-row sm:items-center" style={{ animationDelay: '240ms' }}>
              <label htmlFor="landing-email" className="sr-only">Enter your email</label><input id="landing-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email" className="landing-focus min-w-0 flex-1 rounded-lg border-0 bg-transparent px-3 py-3 text-sm text-[var(--pm-ink)] outline-none placeholder:text-[var(--pm-muted)]" />
              <button type="submit" className="landing-primary-cta landing-focus w-full shrink-0 rounded-lg bg-[var(--pm-ink)] px-4 py-3 text-xs font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 sm:w-auto sm:px-5 sm:text-sm">Start Free Trial</button>
            </form>
            <a href="#tools" className="hero-enter landing-focus mt-6 inline-flex items-center gap-2 rounded text-sm font-medium text-[var(--pm-body)] hover:text-[var(--pm-blue)]" style={{ animationDelay: '320ms' }}><span className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--pm-border)] bg-white text-[var(--pm-ink)]"><MaterialIcon name="south" className="text-[15px]" /></span>Discover more</a>
          </div>

          <div className="hero-art relative mx-auto w-full max-w-[520px] lg:mx-0">
            <div className="hero-art-circle absolute z-0 rounded-full" />
            <img src="/hero-cutout.webp" width={1000} height={868} alt="Smiling man in glasses working on a laptop" className="hero-cutout absolute z-10 h-auto max-w-none" />
            <HeroTelemetry />
          </div>
        </section>
      </header>

      <section id="tools" tabIndex={-1} aria-label="Tools and check types supported by PulseMonitor" className="scroll-reveal border-y border-[var(--pm-border)] bg-white px-5 py-6 sm:px-6 lg:py-7">
        <div className="mx-auto max-w-[1120px]"><p className="text-center text-3xl font-bold tracking-wide text-[var(--pm-body)]">Works with the tools you use</p><div className="mx-auto mt-4 grid max-w-4xl grid-cols-3 items-center gap-3 text-center font-extrabold sm:grid-cols-6 sm:gap-6">{['HTTP', 'HTTPS', 'DNS', 'TCP', 'API', 'SDK'].map((tool, index) => <span key={tool} className={`text-sm font-semibold tracking-[.08em] ${index % 2 === 0 ? 'text-[var(--pm-muted)]' : 'text-[var(--pm-muted)]'}`}>{tool}</span>)}</div></div>
      </section>

      <main>
        <section id="features" tabIndex={-1} className={`landing-content-section scroll-mt-20 px-5 py-20 sm:px-6 lg:px-0 lg:py-24 ${arrivalSection === 'features' ? 'is-arrival' : ''}`}>
          <div className="mx-auto max-w-[1120px]">
            <div className="scroll-reveal grid items-end gap-6 md:grid-cols-12"><div className="md:col-span-7"><Eyebrow>The essentials, together</Eyebrow><h2 id="features-heading" className="landing-section-heading mt-4 max-w-xl text-[30px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[38px]">One view of everything that keeps your service running.</h2></div><p className="max-w-lg text-pretty text-[15px] leading-7 text-[var(--pm-body)] md:col-span-5 md:justify-self-end">PulseMonitor gives your team enough detail to investigate quickly, while keeping day-to-day status easy to understand.</p></div>
            <div className="landing-feature-grid mt-10 grid items-stretch gap-3">
              <FeatureRow order={0} icon="public" index="01" title="Monitor from every check" text="Run HTTP, HTTPS, TCP, and DNS checks. Give each service an owner, project, and clear status." />
              <FeatureRow order={1} icon="query_stats" index="02" title="Find performance changes" text="Compare response times and uptime history when a service starts behaving differently." />
              <FeatureRow order={2} icon="task_alt" index="03" title="Track incidents in context" text="Keep acknowledgements, updates, resolution notes, and affected monitors connected to the same record." />
            </div>
          </div>
        </section>

        <section id="platform" tabIndex={-1} aria-labelledby="platform-heading" className={`landing-content-section landing-tinted-section scroll-mt-20 bg-[var(--pm-raised)] px-5 py-20 sm:px-6 lg:px-0 lg:py-24 ${arrivalSection === 'platform' ? 'is-arrival' : ''}`}>
          <div className="mx-auto max-w-[1120px]">
            <div className="scroll-reveal max-w-2xl"><Eyebrow>For the people behind the service</Eyebrow><h2 id="platform-heading" className="landing-section-heading mt-4 text-[30px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[38px]">Less time checking. More time building.</h2><p className="mt-4 text-pretty text-[15px] leading-7 text-[var(--pm-body)]">Keep your team focused on the work that matters, with a clear picture when something changes.</p></div>
            <div className="mt-8 grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">{[
              { image: 'photo-1519389950473-47ba0277781c', alt: 'A team working together around a table', label: 'Shared visibility', caption: 'Give everyone the same view of service health.' },
              { image: 'photo-1558494949-ef010cbdcc31', alt: 'Rows of servers in a data center', label: 'Reliable infrastructure', caption: 'Keep an eye on the services your work depends on.' },
              { image: 'photo-1498050108023-c5249f4df085', alt: 'Developer working at a laptop', label: 'Time for the real work', caption: 'Spend less of the day refreshing status pages.' },
            ].map(({ image, alt, label, caption }, index) => <article key={label} style={{ '--reveal-delay': `${index * 90}ms` } as React.CSSProperties} className="landing-feature-card landing-photo-card scroll-reveal flex h-full flex-col overflow-hidden rounded-xl border border-[var(--pm-border)] bg-white shadow-[0_20px_50px_rgba(16,16,90,.08)]"><img src={`https://images.unsplash.com/${image}?auto=format&fit=crop&w=900&q=80`} alt={alt} loading="lazy" decoding="async" className="h-52 w-full object-cover" /><div className="flex flex-1 flex-col p-5"><h3 className="text-base font-semibold text-[var(--pm-ink)]">{label}</h3><p className="mt-1.5 flex-1 text-sm leading-6 text-[var(--pm-body)]">{caption}</p></div></article>)}</div>
          </div>
        </section>

        <section id="tutorial" tabIndex={-1} className={`landing-content-section scroll-mt-20 px-5 py-20 sm:px-6 lg:px-0 lg:py-24 ${arrivalSection === 'tutorial' ? 'is-arrival' : ''}`}>
          <div className="mx-auto max-w-[1120px]">
            <header className="landing-section-divider scroll-reveal max-w-3xl border-b border-[var(--pm-border)] pb-8"><Eyebrow>Project tutorial</Eyebrow>
              <h2 className="landing-section-heading mt-4 text-[30px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[38px]">A practical guide to monitoring services with PulseMonitor</h2>
              <p className="mt-4 text-pretty text-[15px] leading-7 text-[var(--pm-body)]">PulseMonitor brings your service checks, uptime information, and incident records into one workspace. Here is how to get started and use it day to day.</p>
              <Link to="/docs/tutorial" className="landing-focus mt-5 inline-flex items-center gap-1.5 rounded text-sm font-semibold text-[var(--pm-blue)] hover:underline underline-offset-4">Read the full tutorial <MaterialIcon name="arrow_forward" className="text-[18px]" /></Link>
            </header>
            <div className="grid gap-8 border-b border-[var(--pm-border)] py-8 sm:grid-cols-2 lg:grid-cols-3">{[
              { number: '1', title: 'Create a workspace for your team', text: 'Create an account, verify your email, and set up an organization. Projects help group related services, so the important monitors are easier to find as your workspace grows.' },
              { number: '2', title: 'Add the services you want to watch', text: 'Add a monitor for a website or API endpoint and choose the check details available in the workspace. The overview brings monitor status and recent service activity together.' },
              { number: '3', title: 'Follow up when something changes', text: 'When a monitor needs attention, use the incident view to follow its status and updates. Logs and notifications help your team keep relevant operational context close by.' },
            ].map(({ number, title, text }, index) => <article key={number} style={{ '--reveal-delay': `${index * 90}ms` } as React.CSSProperties} className="scroll-reveal"><span className={`tutorial-step-badge flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${index === 0 ? 'bg-[var(--pm-success-soft)] text-[var(--pm-success)]' : index === 1 ? 'bg-[var(--pm-accent-soft)] text-[var(--pm-blue)]' : 'bg-[var(--pm-accent-soft)] text-[var(--pm-ink)]'}`}>{number}</span><h3 className="mt-5 text-lg font-semibold text-[var(--pm-ink)]">{title}</h3><p className="mt-2 text-sm leading-7 text-[var(--pm-body)]">{text}</p></article>)}</div>
          </div>
        </section>

        <section id="pricing" tabIndex={-1} className={`landing-content-section landing-pricing-section scroll-mt-20 bg-[linear-gradient(180deg,var(--pm-accent-soft)_0%,#fff_80%)] px-5 py-20 sm:px-6 lg:px-0 lg:py-24 ${arrivalSection === 'pricing' ? 'is-arrival' : ''}`}>
          <div className="mx-auto max-w-[1120px]"><div className="scroll-reveal mx-auto max-w-2xl text-center"><Eyebrow>Pricing</Eyebrow><h2 className="landing-section-heading mt-4 text-[30px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[38px]">Find the right fit for your team.</h2><p className="mt-4 text-pretty text-[15px] leading-7 text-[var(--pm-body)]">Plan details are still being finalized. Create an account to get started and talk with us about what your team needs.</p></div>
            <div className="landing-pricing-grid mt-10 grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3"><PlanCard order={0} name="Starter" audience="For an individual project" description="Keep an eye on the endpoints you depend on day to day." features={['Monitor websites and APIs', 'Review uptime and response times', 'Track service incidents']} /><PlanCard order={1} name="Team" audience="For teams working together" description="Give teammates shared context when service health changes." features={['Organize services into projects', 'Share incident updates', 'Manage team access']} featured /><PlanCard order={2} name="Business" audience="For multiple services and teams" description="Bring service health and operational work into one workspace." features={['Group work by organization', 'Review monitors and incidents together', 'Configure notifications']} /></div>
          </div>
        </section>

        <LandingFaq arrival={arrivalSection === 'faq'} eyebrow={<Eyebrow>FAQ</Eyebrow>} />
      </main>

      <footer className="scroll-reveal landing-tinted-section border-t border-[var(--pm-border)] bg-[var(--pm-raised)] px-5 py-12 sm:px-6 lg:px-0">
        <div className="mx-auto max-w-[1120px]"><div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12"><div className="lg:col-span-5"><Link to="/" className="landing-focus inline-flex rounded-md"><Logo size="sm" nameClassName="text-base text-[var(--pm-ink)]" /></Link><p className="mt-4 max-w-xs text-sm leading-6 text-[var(--pm-body)]">Service monitoring and incident visibility for teams that want to know when things change.</p></div><div className="lg:col-span-3"><h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--pm-ink)]">Product</h2><ul className="mt-4 space-y-3 text-sm text-[var(--pm-body)]"><li><a href="#platform" className="landing-focus rounded hover:text-[var(--pm-blue)]">Platform</a></li><li><a href="#tutorial" className="landing-focus rounded hover:text-[var(--pm-blue)]">How it works</a></li><li><a href="#pricing" className="landing-focus rounded hover:text-[var(--pm-blue)]">Pricing</a></li><li><a href="#faq" className="landing-focus rounded hover:text-[var(--pm-blue)]">FAQ</a></li></ul></div><div className="lg:col-span-4"><h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--pm-ink)]">Resources</h2><ul className="mt-4 space-y-3 text-sm text-[var(--pm-body)]"><li><Link to="/docs/tutorial" className="landing-focus rounded hover:text-[var(--pm-blue)]">Project tutorial</Link></li><li><Link to="/docs/sdk" className="landing-focus rounded hover:text-[var(--pm-blue)]">SDK integration guide</Link></li><li><a href="https://github.com/Klab-Rwanda/uptime-tracker" className="landing-focus rounded hover:text-[var(--pm-blue)]">Source code</a></li><li><a href="https://github.com/Klab-Rwanda/uptime-tracker/blob/main/README.md" className="landing-focus rounded hover:text-[var(--pm-blue)]">Project README</a></li></ul></div></div><div className="mt-10 border-t border-[var(--pm-border)] pt-6 text-xs text-[var(--pm-body)]"><p>© {new Date().getFullYear()} PulseMonitor. Service monitoring and incident visibility.</p></div></div>
      </footer>
    </div>
  );
};

export default LandingPage;
