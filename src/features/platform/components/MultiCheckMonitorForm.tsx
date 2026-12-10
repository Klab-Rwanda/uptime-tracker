import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, Copy } from 'lucide-react';
import type { Client } from '../../client/types/client.types';
import { useChannels } from '../../notifications/hooks/useChannels';
import { useOrganizationOwnerEmail } from '../../notifications/hooks/useOrganizationOwnerEmail';
import { notificationsService } from '../../notifications/services/notificationsService';
import { InlineAlert } from '../../../components/ui/Feedback';
import { buttonClasses, inputClass } from '../../../components/ui/styles';
import { selectClass } from '../../../components/ui/Pagination';
import { INTERVAL_OPTIONS, TIMEOUT_OPTIONS } from '../utils/platform.utils';
import { useAllPlatforms } from '../hooks/usePlatforms';
import { platformService } from '../services/platformService';
import { monitorsApi, type ApiMonitorBatchItem } from '../../../services/monitoringApi';
import { getUserMessage } from '../../../services/apiClient';
import { apiKeysApi, type ApiKey } from '../../../services/monitoringApi';
import { useApiData } from '../../../hooks/useApiData';
import { requireOrganizationId } from '../../../services/organizationStore';
import { getProjectHost, validateTcpHost } from '../utils/tcpHost.mjs';

type CheckType = 'http' | 'tcp' | 'dns' | 'sdk';
const CHECKS: Array<{ id: CheckType; label: string; suffix: string }> = [
  { id: 'http', label: 'HTTP(S)', suffix: 'HTTP' },
  { id: 'tcp', label: 'TCP', suffix: 'TCP' },
  { id: 'dns', label: 'DNS', suffix: 'DNS' },
  { id: 'sdk', label: 'SDK', suffix: 'SDK' },
];
const ADVANCED_RETRIES = [0, 1, 2, 3, 5, 10];
const RETRY_INTERVALS = [10, 30, 60, 120, 300];

const validProjectUrl = (url: string | null | undefined) => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && !!parsed.hostname;
  } catch { return false; }
};

export function MultiCheckMonitorForm({
  projects,
  initialProjectId,
  onCancel,
  onCreated,
}: {
  projects: Client[];
  initialProjectId?: string | null;
  onCancel: () => void;
  onCreated: (projectId: string) => void;
}) {
  const [projectId, setProjectId] = useState(initialProjectId ?? '');
  const [monitorName, setMonitorName] = useState('');
  const [checkTypes, setCheckTypes] = useState<CheckType[]>([]);
  const [port, setPort] = useState('');
  const [tcpHostMode, setTcpHostMode] = useState<'project' | 'custom'>('project');
  const [customTcpHost, setCustomTcpHost] = useState('');
  const [interval, setInterval] = useState(60);
  const [timeout, setTimeout] = useState(10);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [retries, setRetries] = useState(2);
  const [retryInterval, setRetryInterval] = useState(30);
  const [method, setMethod] = useState('GET');
  const [acceptedCodes, setAcceptedCodes] = useState('200');
  const [expectedKeyword, setExpectedKeyword] = useState('');
  const [channelIds, setChannelIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedApiKeyId, setSelectedApiKeyId] = useState('');
  const [createdHeartbeatUrl, setCreatedHeartbeatUrl] = useState<string | null>(null);
  const [createdSdkMonitorId, setCreatedSdkMonitorId] = useState<string | null>(null);
  const [heartbeatLoading, setHeartbeatLoading] = useState(false);
  const [heartbeatError, setHeartbeatError] = useState<string | null>(null);
  const [heartbeatCopied, setHeartbeatCopied] = useState(false);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const ownerEmail = useOrganizationOwnerEmail();
  const { channels, loading: channelsLoading } = useChannels();
  const { platforms: existingMonitors, loading: monitorsLoading, error: monitorsError } = useAllPlatforms();
  const { data: apiKeysData, loading: apiKeysLoading, error: apiKeysError, reload: reloadApiKeys } = useApiData(
    () => apiKeysApi.list(requireOrganizationId()),
    [],
    { errorMessage: 'We could not load API keys. Please try again.' },
  );
  const apiKeys = apiKeysData ?? [];

  useEffect(() => {
    if (!emailTouched) setEmailRecipient(ownerEmail);
  }, [emailTouched, ownerEmail]);

  useEffect(() => {
    if (apiKeysLoading || !apiKeysData) return;
    if (apiKeysData.length === 1) setSelectedApiKeyId(apiKeysData[0].id);
    else if (!apiKeysData.some((key) => key.id === selectedApiKeyId)) setSelectedApiKeyId('');
  }, [apiKeysData, apiKeysLoading, selectedApiKeyId]);

  const project = projects.find((candidate) => candidate.id === projectId);
  const projectHost = useMemo(() => getProjectHost(project?.url), [project?.url]);
  const allSelected = checkTypes.length === CHECKS.length;
  const portNumber = Number(port);
  const validPort = port.trim() !== '' && Number.isInteger(portNumber) && portNumber >= 1 && portNumber <= 65535;
  const tcpHost = tcpHostMode === 'project' ? projectHost : customTcpHost.trim();
  const tcpHostError = tcpHostMode === 'custom' ? validateTcpHost(customTcpHost) : null;
  const validTcpHost = tcpHostMode === 'project' ? Boolean(projectHost) : !tcpHostError;
  const normalizedName = monitorName.trim().toLocaleLowerCase();
  const generatedNames = CHECKS.filter(({ id }) => checkTypes.includes(id)).map(({ suffix }) => `${monitorName.trim()} - ${suffix}`.toLocaleLowerCase());
  const duplicateName = Boolean(normalizedName && existingMonitors.some((monitor) =>
    monitor.clientId === projectId && generatedNames.includes(monitor.name.trim().toLocaleLowerCase()),
  ));
  const validName = monitorName.trim().length >= 2 && monitorName.trim().length <= 60 && !duplicateName;
  const projectUrlIsValid = validProjectUrl(project?.url);
  const validChecks = checkTypes.length > 0 && (!checkTypes.includes('tcp') || (validPort && validTcpHost));
  const sdkSelected = checkTypes.includes('sdk');
  const selectedApiKey = apiKeys.find((key) => key.id === selectedApiKeyId);
  const validApiKey = !sdkSelected || Boolean(selectedApiKey);
  const canStart = Boolean(projectId && projectUrlIsValid && validName && validChecks && validApiKey && (!sdkSelected || (!apiKeysLoading && !apiKeysError && apiKeys.length > 0)) && !monitorsLoading && !monitorsError);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRecipient.trim());

  const updateCheck = (check: CheckType, checked: boolean) => {
    setCheckTypes((current) => checked
      ? CHECKS.map(({ id }) => id).filter((id) => current.includes(id) || id === check)
      : current.filter((id) => id !== check));
    setNotice(null);
  };

  const updateAll = (checked: boolean) => {
    setCheckTypes(checked ? CHECKS.map(({ id }) => id) : []);
    setNotice(null);
  };

  const toggleChannel = (id: string) => setChannelIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canStart) return;
    if (!project) return;
    if (emailEnabled && !validEmail) {
      setNotice('Enter a valid email address for alerts.');
      return;
    }
    setNotice(null);
    setSaving(true);
    let monitorsCreated = false;
    try {
      const emailChannel = emailEnabled ? await notificationsService.getOrCreateEmailChannel(emailRecipient) : null;
      const notificationChannelIds = emailChannel ? [...channelIds, emailChannel.id] : channelIds;
      const monitors: ApiMonitorBatchItem[] = CHECKS.filter(({ id }) => checkTypes.includes(id)).map(({ id, suffix }) => {
        const type: ApiMonitorBatchItem['type'] = id === 'http'
          ? (project.url?.trim().toLowerCase().startsWith('https://') ? 'https' : 'http')
          : id === 'sdk' ? 'sdk' : id;
        return {
          type,
          name: `${monitorName.trim()} - ${suffix}`,
          port: id === 'tcp' ? portNumber : undefined,
          target: id === 'tcp' ? tcpHost : undefined,
          api_key_id: id === 'sdk' ? selectedApiKeyId : undefined,
          interval_seconds: interval,
          timeout_seconds: timeout,
          retries,
          retry_interval_seconds: retryInterval,
          method: id === 'http' ? method : undefined,
          accepted_status_codes: id === 'http' ? acceptedCodes.split(/[\s,]+/).filter(Boolean).map(Number) : undefined,
          expected_keyword: id === 'http' ? (expectedKeyword.trim() || null) : undefined,
          notification_channel_ids: notificationChannelIds,
        };
      });
      const created = await platformService.createBatch(project.id, monitors);
      monitorsCreated = true;
      const sdkMonitor = created.find((monitor) => monitor.type === 'sdk' || monitor.type === 'push');
      if (sdkSelected && sdkMonitor) {
        setCreatedSdkMonitorId(sdkMonitor.id);
        setHeartbeatLoading(true);
        setHeartbeatError(null);
        const heartbeatUrl = sdkMonitor.heartbeat_url ?? (await monitorsApi.get(sdkMonitor.id)).heartbeat_url;
        if (heartbeatUrl) setCreatedHeartbeatUrl(heartbeatUrl);
        else setHeartbeatError('The API did not return a heartbeat URL for this SDK monitor.');
        setHeartbeatCopied(false);
      } else if (sdkSelected) {
        setCreatedSdkMonitorId('created');
        setHeartbeatError('The API did not return the created SDK monitor.');
      } else {
        onCreated(project.id);
      }
    } catch (error) {
      if (sdkSelected && monitorsCreated) setHeartbeatError(getUserMessage(error, 'We could not load the heartbeat URL.'));
      else setNotice(getUserMessage(error, 'We could not create these monitors. No monitors were created because the batch is transactional.'));
    } finally {
      setHeartbeatLoading(false);
      setSaving(false);
    }
  };

  const copyHeartbeatUrl = async () => {
    if (!createdHeartbeatUrl) return;
    try {
      await navigator.clipboard.writeText(createdHeartbeatUrl);
      setHeartbeatCopied(true);
    } catch {
      setHeartbeatError('Copying the heartbeat URL failed. Select it and copy it manually.');
    }
  };

  return <form onSubmit={handleSubmit} noValidate className="space-y-6">
    {notice && <InlineAlert tone="error">{notice}</InlineAlert>}
    {(createdSdkMonitorId || heartbeatLoading || heartbeatError) && <div className="space-y-3 rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900/50 dark:bg-green-950/30" role="status">
      <div><h3 className="text-sm font-semibold text-green-900 dark:text-green-200">SDK monitor created</h3><p className="mt-1 text-sm text-green-800 dark:text-green-300">Call this URL periodically from your monitored application to report a heartbeat. Keep it secret.</p></div>
      {heartbeatLoading ? <p className="text-sm text-gray-600 dark:text-gray-300">Loading heartbeat URL…</p> : heartbeatError ? <p className="text-sm text-red-700 dark:text-red-300">{heartbeatError}</p> : createdHeartbeatUrl && <div className="flex flex-col gap-2 sm:flex-row"><code className="min-w-0 flex-1 select-all break-all rounded-md bg-white px-3 py-2 font-mono text-sm text-gray-900 dark:bg-gray-900 dark:text-gray-100">{createdHeartbeatUrl}</code><button type="button" onClick={() => void copyHeartbeatUrl()} className={buttonClasses.secondary}>{heartbeatCopied ? <Check size={15} /> : <Copy size={15} />}{heartbeatCopied ? 'Copied' : 'Copy'}</button></div>}
      <button type="button" onClick={() => onCreated(projectId)} className="text-sm font-medium text-green-800 underline dark:text-green-300">Continue to project</button>
    </div>}

    <div>
      <label htmlFor="monitor-project" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Project <span className="text-red-600">*</span></label>
      <select id="monitor-project" value={projectId} onChange={(event) => { setProjectId(event.target.value); setNotice(null); }} required className={selectClass}>
        <option value="">Select a project</option>
        {projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <div className="mt-4">
        <label htmlFor="monitor-name" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Monitor name <span className="text-red-600">*</span></label>
        <input id="monitor-name" value={monitorName} onChange={(event) => setMonitorName(event.target.value)} maxLength={60} required minLength={2} placeholder="Checkout API" className={inputClass} />
        <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">Use 2–60 characters. Names must be unique within this project.</p>
        {duplicateName && <p className="mt-1.5 text-xs text-red-600">A monitor with this name already exists in this project.</p>}
        {monitorName.trim().length > 0 && monitorName.trim().length < 2 && <p className="mt-1.5 text-xs text-red-600">Monitor name must be at least 2 characters.</p>}
        {monitorsLoading && <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">Checking existing monitor names…</p>}
        {monitorsError && <p className="mt-1.5 text-xs text-red-600">Existing monitor names could not be checked. Try again before continuing.</p>}
      </div>
      {project && <div className="mt-3 space-y-1.5">
        <label htmlFor="project-target-url" className="block text-xs font-medium text-gray-500 dark:text-gray-400">Project URL (read only)</label>
        <input id="project-target-url" value={project.url ?? ''} readOnly placeholder="No URL saved for this project" className={`${inputClass} bg-gray-50 dark:bg-gray-900/60`}/>
        {!project.url ? <p className="text-xs text-amber-700 dark:text-amber-300">Add a URL to this project before monitoring. <Link className="font-medium underline" to={`/projects/edit/${project.id}`}>Edit project</Link></p> : !projectUrlIsValid ? <p className="text-xs text-red-600">This project URL is invalid. Edit the project URL before monitoring.</p> : <p className="text-xs text-gray-500 dark:text-gray-400">Checks will use this project URL.</p>}
      </div>}
    </div>

    <fieldset>
      <legend className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">What should we check? Select one or more.</legend>
      <label className="mb-3 flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 px-3 py-2.5 text-sm font-semibold text-gray-800 dark:border-gray-700 dark:text-gray-100">
        <input type="checkbox" checked={allSelected} onChange={(event) => updateAll(event.target.checked)} className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"/>
        Select all
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        {CHECKS.map(({ id, label }) => <label key={id} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-3 text-sm transition ${checkTypes.includes(id) ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-indigo-200' : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700/40'}`}><input type="checkbox" checked={checkTypes.includes(id)} onChange={(event) => updateCheck(id, event.target.checked)} className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"/>{label}</label>)}
      </div>
    </fieldset>

    {checkTypes.includes('http') && <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700"><h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">HTTP(S)</h3><p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Checks the project URL: {project?.url || 'Select a project with a URL'}.</p></div>}
    {checkTypes.includes('tcp') && <div className="space-y-3"><div><label htmlFor="tcp-host-mode" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">TCP host</label><select id="tcp-host-mode" value={tcpHostMode} onChange={(event) => setTcpHostMode(event.target.value as 'project' | 'custom')} className={selectClass}><option value="project">Use project URL</option><option value="custom">Use another IP address</option></select></div><div className="grid grid-cols-[minmax(0,1fr)_auto_7rem] items-center gap-2">{tcpHostMode === 'project' ? <span className="min-w-0 break-all rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">{projectHost || 'host'}</span> : <input id="tcp-custom-host" value={customTcpHost} onChange={(event) => setCustomTcpHost(event.target.value)} aria-label="TCP host or IP address" aria-invalid={Boolean(tcpHostError)} placeholder="8.8.8.8" className={`${inputClass} min-w-0`}/>}<span aria-hidden="true">:</span><input id="monitor-port" type="number" min={1} max={65535} step={1} required aria-invalid={!validPort} value={port} onChange={(event) => setPort(event.target.value)} placeholder="5432" className={`${inputClass} w-full min-w-0`}/></div>{tcpHostMode === 'custom' && tcpHostError && <p className="text-xs text-red-600">{tcpHostError}</p>}{tcpHostMode === 'project' && !projectHost && <p className="text-xs text-red-600">The project URL does not contain a valid host.</p>}<p className="text-xs text-gray-500 dark:text-gray-400">Enter a port from 1 to 65535.</p>{!validPort && <p className="text-xs text-red-600">Enter a port from 1 to 65535.</p>}</div>}
    {checkTypes.includes('dns') && <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700"><h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">DNS</h3><p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Domain derived from project URL: {projectHost || 'Select a project with a valid URL'}.</p></div>}
    {checkTypes.includes('sdk') && <div className="space-y-2 rounded-lg border border-gray-200 p-4 dark:border-gray-700"><label htmlFor="monitor-api-key" className="block text-sm font-medium text-gray-700 dark:text-gray-300">API key <span className="text-red-600">*</span></label>{apiKeysLoading ? <p className="text-sm text-gray-500 dark:text-gray-400">Loading API keys…</p> : apiKeysError ? <div className="space-y-2"><p className="text-sm text-red-600">{apiKeysError}</p><button type="button" onClick={() => void reloadApiKeys()} className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">Retry</button></div> : apiKeys.length === 0 ? <p className="text-sm text-gray-600 dark:text-gray-300">You don't have any API keys yet. <Link to="/api-keys" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">Generate one on the API keys page</Link>.</p> : <><select id="monitor-api-key" value={selectedApiKeyId} onChange={(event) => setSelectedApiKeyId(event.target.value)} required aria-invalid={!selectedApiKey} className={selectClass}><option value="">Select an API key</option>{apiKeys.map((key: ApiKey) => <option key={key.id} value={key.id}>{key.name} ({key.key_prefix}…)</option>)}</select>{!selectedApiKey && <p className="text-xs text-red-600">Select an API key to create an SDK monitor.</p>}</>}</div>}

    {checkTypes.length > 0 && <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-900/60"><p className="text-sm font-medium text-gray-700 dark:text-gray-300">Monitors to create</p><ul className="mt-2 space-y-1 text-sm text-gray-600 dark:text-gray-400">{CHECKS.filter(({ id }) => checkTypes.includes(id)).map(({ id, suffix }) => <li key={id}>{monitorName.trim() || '<Monitor name>'} - {suffix}{id === 'tcp' ? ` (${tcpHost || 'host'}:${port || '5432'})` : ''}</li>)}</ul></div>}

    <div className="grid gap-4 sm:grid-cols-2">
      <div><label htmlFor="monitor-interval" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Check frequency</label><select id="monitor-interval" value={interval} onChange={(event) => setInterval(Number(event.target.value))} className={selectClass}>{INTERVAL_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
      <div><label htmlFor="monitor-timeout" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Timeout</label><select id="monitor-timeout" value={timeout} onChange={(event) => setTimeout(Number(event.target.value))} className={selectClass}>{TIMEOUT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
    </div>

    <div className="rounded-lg border border-gray-200 dark:border-gray-700">
      <button type="button" onClick={() => setShowAdvanced((value) => !value)} aria-expanded={showAdvanced} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300"><span>Advanced settings</span><ChevronDown size={16} className={showAdvanced ? 'rotate-180 transition-transform' : 'transition-transform'}/></button>
      {showAdvanced && <div className="grid gap-4 border-t border-gray-200 p-4 sm:grid-cols-2 dark:border-gray-700">
        <div><label htmlFor="monitor-retries" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Retries</label><select id="monitor-retries" value={retries} onChange={(event) => setRetries(Number(event.target.value))} className={selectClass}>{ADVANCED_RETRIES.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
        <div><label htmlFor="monitor-retry-interval" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Time between retries</label><select id="monitor-retry-interval" value={retryInterval} onChange={(event) => setRetryInterval(Number(event.target.value))} className={selectClass}>{RETRY_INTERVALS.map((value) => <option key={value} value={value}>{value} seconds</option>)}</select></div>
        {checkTypes.includes('http') && <><div><label htmlFor="monitor-method" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Request method</label><select id="monitor-method" value={method} onChange={(event) => setMethod(event.target.value)} className={selectClass}><option value="GET">GET</option><option value="HEAD">HEAD</option></select></div><div><label htmlFor="monitor-codes" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Accepted status codes</label><input id="monitor-codes" value={acceptedCodes} onChange={(event) => setAcceptedCodes(event.target.value)} className={inputClass}/></div><div className="sm:col-span-2"><label htmlFor="monitor-keyword" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Page must contain (optional)</label><input id="monitor-keyword" value={expectedKeyword} onChange={(event) => setExpectedKeyword(event.target.value)} placeholder="e.g. Welcome" className={inputClass}/></div></>}
      </div>}
    </div>

    <fieldset>
      <legend className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Send alerts to</legend>
      <div className="mb-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-gray-900 dark:text-white">
          <input type="checkbox" checked={emailEnabled} onChange={(event) => setEmailEnabled(event.target.checked)} className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
          Email
        </label>
        {emailEnabled && <div className="mt-3">
          <label htmlFor="monitor-alert-email" className="mb-1.5 block text-sm text-gray-700 dark:text-gray-300">Alert email</label>
          <input id="monitor-alert-email" type="email" value={emailRecipient} onChange={(event) => { setEmailRecipient(event.target.value); setEmailTouched(true); }} className={inputClass} required aria-invalid={!validEmail} />
          {emailRecipient && !validEmail && <p className="mt-1 text-xs text-red-600">Enter a valid email address.</p>}
        </div>}
      </div>
      {channelsLoading ? <p className="text-sm text-gray-500">Loading other alert channels…</p> : channels.filter((channel) => channel.type !== 'email').length === 0 ? <p className="text-sm text-gray-500 dark:text-gray-400">No other alert channels yet.</p> : <div className="grid gap-2 sm:grid-cols-2">{channels.filter((channel) => channel.type !== 'email').map((channel) => <label key={channel.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/40"><input type="checkbox" checked={channelIds.includes(channel.id)} onChange={() => toggleChannel(channel.id)} className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"/><span><span className="block font-medium text-gray-900 dark:text-white">{channel.name}</span><span className="block text-xs capitalize text-gray-500">{channel.type}</span></span></label>)}</div>}
    </fieldset>

    <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-6 dark:border-gray-700"><button type="button" onClick={onCancel} disabled={saving} className={buttonClasses.secondary}>Cancel</button><button type="submit" disabled={!canStart || saving || Boolean(createdSdkMonitorId)} className={buttonClasses.primary}>{saving ? 'Creating monitors…' : 'Start monitoring'}</button></div>
  </form>;
}
