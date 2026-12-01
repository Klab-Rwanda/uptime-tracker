import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useApiData } from '../../../hooks/useApiData';
import { requireOrganizationId } from '../../../services/organizationStore';
import { statusPagesApi, type ApiStatusPageGroup } from '../../../services/monitoringApi';
import { useAllPlatforms } from '../../platform/hooks/usePlatforms';
import { getFieldErrors, getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63);

const label = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300';

export const StatusPageEditorPage = () => {
  const { pageId } = useParams<{ pageId: string }>();
  const isEdit = Boolean(pageId);
  const navigate = useNavigate();
  const { platforms, loading: platformsLoading } = useAllPlatforms();
  const existing = useApiData(() => statusPagesApi.get(pageId ?? ''), [pageId], {
    enabled: isEdit,
    errorMessage: 'We could not load this status page. Please try again.',
  });

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [customDomain, setCustomDomain] = useState('');
  const [groups, setGroups] = useState<ApiStatusPageGroup[]>([{ name: 'Services', monitor_ids: [] }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const page = existing.data;
    if (!page) return;
    setTitle(page.title);
    setSlug(page.slug);
    setSlugTouched(true);
    setCustomDomain(page.custom_domain ?? '');
    setGroups(page.groups.length ? page.groups : [{ name: 'Services', monitor_ids: [] }]);
  }, [existing.data]);

  const updateGroup = (index: number, next: Partial<ApiStatusPageGroup>) =>
    setGroups((prev) => prev.map((g, i) => (i === index ? { ...g, ...next } : g)));

  const toggleMonitor = (index: number, monitorId: string) =>
    updateGroup(index, {
      monitor_ids: groups[index].monitor_ids.includes(monitorId)
        ? groups[index].monitor_ids.filter((id) => id !== monitorId)
        : [...groups[index].monitor_ids, monitorId],
    });

  const validate = () => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Give this status page a title.';
    if (!SLUG_PATTERN.test(slug)) {
      next.slug = 'Use 3–63 lowercase letters, numbers or hyphens, not starting or ending with a hyphen.';
    }
    if (customDomain.trim() && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(customDomain.trim())) {
      next.customDomain = 'Enter a domain like status.yourcompany.com (no https://).';
    }
    groups.forEach((g, i) => {
      if (!g.name.trim()) next[`group-${i}`] = 'Give this group a name.';
    });
    return next;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const validation = validate();
    setErrors(validation);
    if (Object.keys(validation).length) return;

    const body = {
      title: title.trim(),
      slug,
      custom_domain: customDomain.trim() || null,
      groups: groups.map((g) => ({ name: g.name.trim(), monitor_ids: g.monitor_ids })),
    };
    setSaving(true);
    try {
      if (isEdit && pageId) await statusPagesApi.update(pageId, body);
      else await statusPagesApi.create(requireOrganizationId(), body);
      navigate('/status-pages');
    } catch (err) {
      const fieldErrors = getFieldErrors(err, { title: 'title', slug: 'slug', custom_domain: 'customDomain' });
      if (Object.keys(fieldErrors).length) {
        setErrors(fieldErrors);
        setFormError('Please fix the highlighted fields.');
      } else {
        setFormError(getUserMessage(err, 'We could not save this status page. Please try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && existing.loading) return <LoadingState label="Loading status page…" />;
  if (isEdit && existing.error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState title="Status page unavailable" message={existing.error} onRetry={() => void existing.reload()} />
      </div>
    );
  }

  const fieldError = (key: string) => errors[key] && <p className="mt-1.5 text-xs text-red-600">{errors[key]}</p>;

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/status-pages" className="mb-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
          <ArrowLeft size={14} />
          Status pages
        </Link>
        <PageHeader
          title={isEdit ? 'Edit status page' : 'New status page'}
          description="Only platform names and their status are shown publicly — never URLs or error details."
        />

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {formError && <InlineAlert tone="error">{formError}</InlineAlert>}

          <section className={`${cardClass} space-y-5 p-6`}>
            <div>
              <label htmlFor="sp-title" className={label}>Title</label>
              <input
                id="sp-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                placeholder="Acme Status"
                className={inputClass}
              />
              {fieldError('title')}
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="sp-slug" className={label}>Public address</label>
                <div className="flex items-center rounded-lg border border-gray-300 bg-gray-50 pl-3 text-sm text-gray-500 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 dark:border-gray-600 dark:bg-gray-900">
                  /status/
                  <input
                    id="sp-slug"
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value.toLowerCase());
                      setSlugTouched(true);
                    }}
                    placeholder="acme"
                    className="min-w-0 flex-1 rounded-r-lg border-0 bg-white px-2 py-2 text-gray-900 outline-none dark:bg-gray-900 dark:text-white"
                  />
                </div>
                {fieldError('slug')}
              </div>
              <div>
                <label htmlFor="sp-domain" className={label}>
                  Custom domain <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <input
                  id="sp-domain"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  placeholder="status.acme.com"
                  className={inputClass}
                />
                {fieldError('customDomain')}
              </div>
            </div>
          </section>

          <section className={`${cardClass} p-6`}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Groups</h2>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">Organize platforms into sections, e.g. "Website" and "API".</p>
              </div>
              <button
                type="button"
                className={buttonClasses.secondary}
                onClick={() => setGroups((prev) => [...prev, { name: '', monitor_ids: [] }])}
              >
                <Plus size={15} />
                Add group
              </button>
            </div>

            {platformsLoading ? (
              <LoadingState label="Loading platforms…" />
            ) : platforms.length === 0 ? (
              <EmptyState
                title="No platforms to show yet"
                message="Add platforms first, then choose which ones appear on this page."
                action={<Link to="/platforms/add" className={buttonClasses.primary}>Add platform</Link>}
              />
            ) : (
              <div className="space-y-4">
                {groups.map((group, index) => (
                  <div key={index} className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                    <div className="mb-3 flex items-start gap-2">
                      <div className="flex-1">
                        <label htmlFor={`group-${index}`} className="sr-only">Group name</label>
                        <input
                          id={`group-${index}`}
                          value={group.name}
                          onChange={(e) => updateGroup(index, { name: e.target.value })}
                          placeholder="Group name"
                          className={inputClass}
                        />
                        {fieldError(`group-${index}`)}
                      </div>
                      {groups.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setGroups((prev) => prev.filter((_, i) => i !== index))}
                          className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          aria-label={`Remove group ${group.name || index + 1}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {platforms.map((p) => (
                        <label key={p.id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                          <input
                            type="checkbox"
                            checked={group.monitor_ids.includes(p.id)}
                            onChange={() => toggleMonitor(index, p.id)}
                            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="truncate">{p.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => navigate('/status-pages')} className={buttonClasses.secondary}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={buttonClasses.primary}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create status page'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
