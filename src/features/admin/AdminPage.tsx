import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { AlertCircle, RefreshCw, Search } from 'lucide-react';
import { ApiError } from '../../services/apiClient';
import type { Organization } from '../client/services/organizationsService';
import { adminService, type AdminRow, type Heartbeat, type HeartbeatPage } from './adminService';

type Context = { orgs: Organization[]; orgsLoading: boolean; organizationError: unknown; isTestMode: boolean };
type PlatformData = { monitor: AdminRow; latest: Heartbeat | null };
type HistoryState = { items: Heartbeat[]; cursor: string | null };
type AuditCursor = Record<string, string | null>;
const TITLES: Record<string, string> = { organizations: 'Organizations', projects: 'Projects', 'audit-logs': 'Audit logs' };
const PAGE_SIZES = [25, 50, 100, 200];
const asRows = (value: unknown): AdminRow[] => Array.isArray(value) ? value.filter((row): row is AdminRow => !!row && typeof row === 'object') : [];
const toText = (value: unknown) => value == null ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
const titleCase = (value: string) => value.replace(/_/g, ' ').replace(/^./, (char) => char.toUpperCase());
const formatDate = (value: unknown) => {
  if (typeof value !== 'string') return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  const status = error instanceof ApiError ? error.status : 0;
  const title = status === 401 ? 'Sign in required' : status === 403 ? 'Access denied' : 'Could not load this page';
  const message = status === 401 ? 'Your session is no longer valid. Sign in again to continue.' : status === 403 ? 'Your account cannot access this data. The API has denied this request.' : error instanceof Error ? error.message : 'Please try again.';
  return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/30"><div className="flex items-start gap-2"><AlertCircle size={17} className="mt-0.5 shrink-0 text-red-600"/><div><h2 className="font-semibold text-red-800 dark:text-red-300">{title}</h2><p className="mt-1 text-sm text-red-700 dark:text-red-400">{message}</p>{retry && status !== 401 && <button onClick={retry} className="mt-3 text-sm font-semibold text-indigo-700 dark:text-indigo-300">Try again</button>}</div></div></div>;
}

function LoadingState({ label }: { label: string }) {
  return <div role="status" className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-800">Loading {label}…</div>;
}

function EmptyState({ children }: { children: string }) {
  return <div className="rounded-xl border border-dashed border-gray-300 px-5 py-12 text-center dark:border-gray-700"><p className="font-medium text-gray-800 dark:text-gray-200">{children}</p><p className="mt-1 text-sm text-gray-500 dark:text-gray-400">No matching records were returned by the API.</p></div>;
}

function DataTable({ rows, columns, renderCell }: { rows: AdminRow[]; columns: string[]; renderCell?: (row: AdminRow, key: string) => ReactNode }) {
  if (rows.length === 0) return <EmptyState>Nothing to show yet</EmptyState>;
  return <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900/60 dark:text-gray-400"><tr>{columns.map((key) => <th key={key} className="px-4 py-3 font-semibold">{titleCase(key)}</th>)}</tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-700">{rows.map((row, index) => <tr key={String(row.id ?? row.user_id ?? index)} className="text-gray-700 dark:text-gray-200">{columns.map((key) => <td key={key} className="max-w-[320px] px-4 py-3 align-top">{renderCell ? renderCell(row, key) : toText(row[key])}</td>)}</tr>)}</tbody></table></div>;
}

const SECRET_FIELD = /(secret|token|password|api.?key|webhook|endpoint|auth|credential|private|url|uri)/i;
function redactChannelConfig(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactChannelConfig);
  if (typeof value === 'string' && /^https?:\/\//i.test(value)) return '[hidden]';
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !SECRET_FIELD.test(key) && !/url/i.test(key)).map(([key, entry]) => [key, redactChannelConfig(entry)]));
}

export function AdminPage() {
  const { orgs, orgsLoading, organizationError, isTestMode } = useOutletContext<Context>();
  const { section = '', id } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState('');
  const [overview, setOverview] = useState<{ organization: Organization; dashboard: AdminRow; summary: AdminRow; incidents: AdminRow[] }[]>([]);
  const [organizations, setOrganizations] = useState<AdminRow[]>([]);
  const [organization, setOrganization] = useState<AdminRow | null>(null);
  const [members, setMembers] = useState<AdminRow[]>([]);
  const [invitations, setInvitations] = useState<AdminRow[]>([]);
  const [organizationTab, setOrganizationTab] = useState<'members' | 'invitations' | 'status-pages' | 'channels'>('members');
  const [optionalRows, setOptionalRows] = useState<AdminRow[]>([]);
  const [projects, setProjects] = useState<AdminRow[]>([]);
  const [project, setProject] = useState<AdminRow | null>(null);
  const [platforms, setPlatforms] = useState<PlatformData[]>([]);
  const [history, setHistory] = useState<Record<string, HistoryState>>({});
  const [historyLoading, setHistoryLoading] = useState<string[]>([]);
  const [historyStatus, setHistoryStatus] = useState('');
  const [historySince, setHistorySince] = useState('');
  const [historyUntil, setHistoryUntil] = useState('');
  const [auditRows, setAuditRows] = useState<AdminRow[]>([]);
  const auditCursorsRef = useRef<AuditCursor>({});
  const [auditHasMore, setAuditHasMore] = useState(false);
  const [auditLoadingMore, setAuditLoadingMore] = useState(false);
  const [auditAction, setAuditAction] = useState('');
  const [auditTarget, setAuditTarget] = useState('');
  const [auditLimit, setAuditLimit] = useState(50);
  const [auditActionInput, setAuditActionInput] = useState('');
  const [auditTargetInput, setAuditTargetInput] = useState('');
  const [auditLimitInput, setAuditLimitInput] = useState(50);
  const title = id ? `${titleCase(section)} details` : TITLES[section] ?? 'Overview';
  const organizationById = useMemo(() => new Map(orgs.map((org) => [org.id, org])), [orgs]);
  const filteredOrganizations = useMemo(() => organizations.filter((row) => `${row.name ?? ''} ${row.slug ?? ''} ${row.id ?? ''}`.toLowerCase().includes(search.toLowerCase())), [organizations, search]);
  const filteredProjects = useMemo(() => projects.filter((row) => `${row.name ?? ''} ${row.organization_name ?? ''}`.toLowerCase().includes(search.toLowerCase())), [projects, search]);

  const fetchAuditPage = useCallback(async (append: boolean) => {
    if (!append) { setLoading(true); setError(null); }
    else setAuditLoadingMore(true);
    try {
      const results = await Promise.all(orgs.map(async (org) => {
        const before = append ? auditCursorsRef.current[org.id] : undefined;
        if (append && !before) return { org, page: { data: [], next_before: null } };
        const page = await adminService.auditLogs(org.id, { action: auditAction || undefined, target_id: auditTarget || undefined, before, limit: auditLimit });
        return { org, page };
      }));
      const nextRows: AdminRow[] = results.flatMap(({ org, page }) => page.data.map((row) => ({ ...row, organization_name: org.name })));
      const nextCursors = Object.fromEntries(results.map(({ org, page }) => [org.id, page.next_before]));
      setAuditRows((previous) => {
        const combined = append ? [...previous, ...nextRows] : nextRows;
        return combined.sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')));
      });
      auditCursorsRef.current = append ? { ...auditCursorsRef.current, ...nextCursors } : nextCursors;
      setAuditHasMore(results.some(({ page }) => Boolean(page.next_before)));
    } catch (err) { setError(err); }
    finally { setLoading(false); setAuditLoadingMore(false); }
  }, [orgs, auditAction, auditTarget, auditLimit]);

  useEffect(() => {
    if (isTestMode) { setLoading(false); return; }
    if (orgsLoading) { setLoading(true); return; }
    if (section === 'audit-logs') { void fetchAuditPage(false); return; }
    let active = true;
    setLoading(true); setError(null);
    const load = async () => {
      try {
        if (!section) {
          const values = await Promise.all(orgs.map(async (org) => {
            const [dashboard, summary, incidents] = await Promise.all([adminService.dashboard(org.id), adminService.dashboardSummary(org.id), adminService.openIncidents(org.id)]);
            return { organization: org, dashboard, summary, incidents };
          }));
          if (active) setOverview(values);
        } else if (section === 'organizations' && !id) {
          if (active) setOrganizations(orgs.map((org) => ({ ...org })));
        } else if (section === 'organizations' && id) {
          const visibleOrganization = organizationById.get(id);
          if (!visibleOrganization) throw new ApiError('This organization is not in the organizations accessible to your account.', 403);
          const [detail, memberList, invitationList] = await Promise.all([adminService.organization(id), adminService.members(id), adminService.invitations(id)]);
          if (active) { setOrganization(detail); setMembers(memberList); setInvitations(invitationList); }
        } else if (section === 'projects' && !id) {
          const values = await Promise.all(orgs.map(async (org) => (await adminService.projects(org.id)).map((row) => ({ ...row, organization_name: org.name }))));
          if (active) setProjects(values.flat());
        } else if (section === 'projects' && id) {
          const detail = await adminService.project(id);
          const orgId = String(detail.organization_id ?? '');
          if (!organizationById.has(orgId)) throw new ApiError('This project is not in the organizations accessible to your account.', 403);
          const monitorRows = await adminService.monitors(orgId, id);
          const withLatest = await Promise.all(monitorRows.map(async (monitor) => {
            const page = await adminService.heartbeats(String(monitor.id), { limit: 1 });
            return { monitor, latest: page.data[0] ?? null };
          }));
          if (active) { setProject(detail); setPlatforms(withLatest); }
        } else if (active) {
          throw new ApiError('Page not found.', 404);
        }
      } catch (err) { if (active) setError(err); }
      finally { if (active) setLoading(false); }
    };
    void load();
    return () => { active = false; };
  }, [orgs, orgsLoading, organizationById, section, id, revision, isTestMode, fetchAuditPage]);

  useEffect(() => {
    if (isTestMode || orgsLoading || section !== 'organizations' || !id || !orgs.some((org) => org.id === id) || (organizationTab !== 'status-pages' && organizationTab !== 'channels')) return;
    let active = true;
    setLoading(true); setError(null);
    const getRelated = async () => {
      try {
        const rows = organizationTab === 'status-pages' ? await adminService.statusPages(id) : await adminService.channels(id);
        if (active) setOptionalRows(organizationTab === 'channels' ? rows.map((row) => ({ id: row.id, name: row.name, type: row.type, config_summary: redactChannelConfig(row.config_summary), created_at: row.created_at, updated_at: row.updated_at })) : rows);
      } catch (err) { if (active) setError(err); }
      finally { if (active) setLoading(false); }
    };
    void getRelated();
    return () => { active = false; };
  }, [orgs, orgsLoading, section, id, organizationTab, revision, isTestMode]);

  const loadHistory = async (monitorId: string, cursor?: string | null) => {
    setHistoryLoading((previous) => [...previous, monitorId]);
    try {
      const page: HeartbeatPage = await adminService.heartbeats(monitorId, {
        cursor: cursor ?? undefined,
        limit: 50,
        status: historyStatus || undefined,
        since: historySince ? new Date(historySince).toISOString() : undefined,
        until: historyUntil ? new Date(historyUntil).toISOString() : undefined,
      });
      setHistory((previous) => {
        const old = cursor ? previous[monitorId]?.items ?? [] : [];
        return { ...previous, [monitorId]: { items: [...old, ...page.data], cursor: page.meta.next_cursor } };
      });
    } catch (err) { setError(err); }
    finally { setHistoryLoading((previous) => previous.filter((item) => item !== monitorId)); }
  };

  const pageTitle = section === 'organizations' && id ? String(organization?.name ?? 'Organization details') : section === 'projects' && id ? String(project?.name ?? 'Project details') : title;
  const retry = () => setRevision((value) => value + 1);

  if (isTestMode) return <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8"><section className="rounded-xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900 dark:bg-amber-950/30"><h1 className="font-semibold text-amber-900 dark:text-amber-200">Test mode · Not connected to backend</h1><p className="mt-2 text-sm text-amber-800 dark:text-amber-300">The local test session does not have an API token. Sign in with a real API account to load organizations and dashboard data.</p></section></div>;

  return <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
    <section className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Accessible organizations only</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">{pageTitle}</h1><p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Data is aggregated from organizations returned by your account.</p></div><button onClick={retry} disabled={loading} className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"><RefreshCw size={15} className={loading ? 'animate-spin' : ''}/>Refresh</button></section>
    {!!organizationError && <ErrorState error={organizationError} retry={retry}/>}
    {!!error && <ErrorState error={error} retry={retry}/>}
    {loading ? <LoadingState label={title.toLowerCase()}/> : !error && section === '' ? <OverviewPage overview={overview}/> : null}

    {!loading && !error && section === 'organizations' && !id && <section className="space-y-4"><label className="relative block max-w-lg"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search organizations by name or slug" className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-3 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:border-gray-600 dark:bg-gray-800 dark:text-white"/></label>{filteredOrganizations.length ? <DataTable rows={filteredOrganizations} columns={['name', 'slug', 'role', 'created_at']} renderCell={(row, key) => key === 'name' ? <Link className="font-medium text-indigo-600 dark:text-indigo-400" to={`/admin/organizations/${row.id}`}>{toText(row.name)}</Link> : key === 'created_at' ? formatDate(row[key]) : toText(row[key])}/> : <EmptyState>No organizations found</EmptyState>}</section>}

    {!loading && !error && section === 'organizations' && !!id && organization && <section className="space-y-5">
      <DataTable rows={[organization]} columns={['name', 'slug', 'role', 'created_at']} renderCell={(row, key) => key === 'created_at' ? formatDate(row[key]) : toText(row[key])}/>
      <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-700">{(['members', 'invitations', 'status-pages', 'channels'] as const).map((tab) => <button key={tab} onClick={() => { setOrganizationTab(tab); setOptionalRows([]); }} className={`border-b-2 px-3 py-2 text-sm font-medium capitalize ${organizationTab === tab ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300' : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}>{tab === 'channels' ? 'Notification channels' : titleCase(tab)}</button>)}</div>
      {loading ? <LoadingState label={titleCase(organizationTab).toLowerCase()}/> : organizationTab === 'members' ? <DataTable rows={members} columns={['full_name', 'email', 'role', 'created_at']} renderCell={(row, key) => key === 'created_at' ? formatDate(row[key]) : toText(row[key])}/> : organizationTab === 'invitations' ? <DataTable rows={invitations} columns={['email', 'role', 'status', 'expires_at', 'created_at']} renderCell={(row, key) => key.endsWith('_at') ? formatDate(row[key]) : toText(row[key])}/> : organizationTab === 'status-pages' ? <DataTable rows={optionalRows} columns={['title', 'slug', 'custom_domain', 'url', 'created_at']} renderCell={(row, key) => key === 'created_at' ? formatDate(row[key]) : toText(row[key])}/> : <DataTable rows={optionalRows} columns={['name', 'type', 'config_summary', 'created_at']} renderCell={(row, key) => key === 'created_at' ? formatDate(row[key]) : toText(row[key])}/>}
    </section>}

    {!loading && !error && section === 'projects' && !id && <section className="space-y-4"><label className="relative block max-w-lg"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects or organizations" className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-3 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:border-gray-600 dark:bg-gray-800 dark:text-white"/></label>{filteredProjects.length ? <DataTable rows={filteredProjects} columns={['name', 'organization_name', 'id', 'created_at']} renderCell={(row, key) => key === 'name' ? <Link className="font-medium text-indigo-600 dark:text-indigo-400" to={`/admin/projects/${row.id}`}>{toText(row.name)}</Link> : key === 'created_at' ? formatDate(row[key]) : toText(row[key])}/> : <EmptyState>No projects found</EmptyState>}</section>}

    {!loading && !error && section === 'projects' && !!id && project && <section className="space-y-5"><DataTable rows={[project]} columns={['name', 'organization_id', 'created_at']} renderCell={(row, key) => key === 'created_at' ? formatDate(row[key]) : key === 'organization_id' ? toText(organizationById.get(String(row[key]))?.name ?? row[key]) : toText(row[key])}/><div><h2 className="mb-3 text-lg font-semibold text-gray-900 dark:text-white">Monitored platforms</h2>{platforms.length === 0 ? <EmptyState>No monitors in this project</EmptyState> : <div className="space-y-4">{platforms.map(({ monitor, latest }) => {
        const monitorId = String(monitor.id);
        const historyState = history[monitorId];
        return <article key={monitorId} className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800"><div className="grid gap-2 sm:grid-cols-3"><div><p className="text-xs text-gray-500">Platform</p><p className="font-medium text-gray-900 dark:text-white">{toText(monitor.name)}</p></div><div><p className="text-xs text-gray-500">URL</p><p className="break-all text-sm text-gray-700 dark:text-gray-200">{toText(monitor.target)}</p></div><div><p className="text-xs text-gray-500">Status</p><p className="text-sm text-gray-700 dark:text-gray-200">{toText(monitor.status)}</p></div></div><p className="mt-3 text-xs text-gray-500">Latest heartbeat: {latest ? `${latest.status} · ${formatDate(latest.checked_at)}${latest.response_time_ms == null ? '' : ` · ${latest.response_time_ms} ms`}` : 'No heartbeat returned'}</p><div className="mt-4 flex flex-wrap items-end gap-3"><label className="text-xs text-gray-500">Heartbeat status<select value={historyStatus} onChange={(event) => setHistoryStatus(event.target.value)} className="mt-1 block rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200"><option value="">All</option><option value="up">Up</option><option value="down">Down</option><option value="pending">Pending</option></select></label><label className="text-xs text-gray-500">Since<input type="datetime-local" value={historySince} onChange={(event) => setHistorySince(event.target.value)} className="mt-1 block rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200"/></label><label className="text-xs text-gray-500">Until<input type="datetime-local" value={historyUntil} onChange={(event) => setHistoryUntil(event.target.value)} className="mt-1 block rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200"/></label><button onClick={() => void loadHistory(monitorId)} disabled={historyLoading.includes(monitorId)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200">{historyLoading.includes(monitorId) ? 'Loading…' : 'Load heartbeat history'}</button></div>{historyState && <div className="mt-4">{historyState.items.length === 0 ? <p className="text-sm text-gray-500">No heartbeats match those filters.</p> : <DataTable rows={historyState.items as unknown as AdminRow[]} columns={['checked_at', 'status', 'response_time_ms', 'message']} renderCell={(row, key) => key === 'checked_at' ? formatDate(row[key]) : toText(row[key])}/ >}{historyState.cursor && <button onClick={() => void loadHistory(monitorId, historyState.cursor)} disabled={historyLoading.includes(monitorId)} className="mt-3 text-sm font-semibold text-indigo-600 dark:text-indigo-400">Load more history</button>}</div>}</article>;
      })}</div>}</div></section>}

    {!loading && !error && section === 'audit-logs' && <section className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><label className="text-sm text-gray-600 dark:text-gray-300">Action<input value={auditActionInput} onChange={(event) => setAuditActionInput(event.target.value)} placeholder="e.g. status_page.deleted" className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"/></label><label className="text-sm text-gray-600 dark:text-gray-300">Target ID<input value={auditTargetInput} onChange={(event) => setAuditTargetInput(event.target.value)} placeholder="UUID" className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"/></label><label className="text-sm text-gray-600 dark:text-gray-300">Rows per organization<select value={auditLimitInput} onChange={(event) => setAuditLimitInput(Number(event.target.value))} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800">{PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select></label><div className="flex items-end"><button onClick={() => { setAuditAction(auditActionInput); setAuditTarget(auditTargetInput); setAuditLimit(auditLimitInput); auditCursorsRef.current = {}; setRevision((value) => value + 1); }} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white"><Search size={15}/>Apply filters</button></div></div>{auditRows.length ? <DataTable rows={auditRows} columns={['created_at', 'organization_name', 'action', 'target_type', 'target_id', 'actor', 'details']} renderCell={(row, key) => key === 'created_at' ? formatDate(row[key]) : toText(row[key])}/> : <EmptyState>No audit logs found</EmptyState>}{auditHasMore && <button onClick={() => void fetchAuditPage(true)} disabled={auditLoadingMore} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200">{auditLoadingMore ? 'Loading…' : 'Load more audit logs'}</button>}</section>}
  </div>;
}

function OverviewPage({ overview }: { overview: { organization: Organization; dashboard: AdminRow; summary: AdminRow; incidents: AdminRow[] }[] }) {
  const totalMonitors = overview.reduce((sum, item) => sum + Number(item.summary.total_monitors ?? 0), 0);
  const totalProjects = overview.reduce((sum, item) => sum + Number(item.summary.total_projects ?? 0), 0);
  const openIncidents = overview.flatMap((item) => item.incidents.map((incident) => ({ ...incident, organization_name: item.organization.name })));
  const statusCounts = overview.reduce((counts, item) => {
    const values = (item.summary.status_counts ?? {}) as Record<string, unknown>;
    for (const [status, count] of Object.entries(values)) counts[status] = (counts[status] ?? 0) + Number(count ?? 0);
    return counts;
  }, {} as Record<string, number>);
  const stats = [{ name: 'Monitors', value: totalMonitors }, { name: 'Projects', value: totalProjects }, { name: 'Open incidents', value: openIncidents.length }, ...Object.entries(statusCounts).map(([name, value]) => ({ name: titleCase(name), value }))];
  return <><section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({ name, value }) => <article key={name} className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800"><p className="text-sm text-gray-500 dark:text-gray-400">{name}</p><p className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">{value}</p></article>)}</section><section className="space-y-4"><h2 className="text-lg font-semibold text-gray-900 dark:text-white">Accessible organizations</h2>{overview.length ? <DataTable rows={overview.map(({ organization, summary, dashboard }) => ({ organization_name: organization.name, role: organization.role, total_projects: summary.total_projects, total_monitors: summary.total_monitors, recent_monitors: asRows(dashboard.monitors).length }))} columns={['organization_name', 'role', 'total_projects', 'total_monitors', 'recent_monitors']}/> : <EmptyState>No accessible organizations</EmptyState>}</section><section className="space-y-4"><h2 className="text-lg font-semibold text-gray-900 dark:text-white">Open incidents</h2><DataTable rows={openIncidents} columns={['title', 'organization_name', 'status', 'started_at', 'monitor_id']} renderCell={(row, key) => key === 'started_at' ? formatDate(row[key]) : toText(row[key])}/></section></>;
}
