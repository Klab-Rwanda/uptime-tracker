import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink, Globe, Plus } from 'lucide-react';
import { useApiData } from '../../../hooks/useApiData';
import { requireOrganizationId } from '../../../services/organizationStore';
import { statusPagesApi, type ApiStatusPage } from '../../../services/monitoringApi';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canEdit, canManageOrganization } from '../../client/services/organizationsService';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';

export const StatusPagesListPage = () => {
  const navigate = useNavigate();
  const { role } = useOrganization();
  const editable = canEdit(role);
  const deletable = canManageOrganization(role);
  const { data, loading, error, reload } = useApiData(() => statusPagesApi.list(requireOrganizationId()), [], {
    errorMessage: 'We could not load your status pages. Please try again.',
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const handleDelete = async (page: ApiStatusPage) => {
    if (!window.confirm(`Delete the status page "${page.title}"? Its public link will stop working.`)) return;
    setBusyId(page.id);
    setNotice(null);
    try {
      await statusPagesApi.remove(page.id);
      setNotice({ tone: 'success', text: `"${page.title}" was deleted.` });
      await reload();
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, 'We could not delete this status page. Please try again.') });
    } finally {
      setBusyId(null);
    }
  };

  const pages = data ?? [];

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="Status pages"
          description="Public pages that show your customers whether your services are up."
          actions={
            editable && (
              <Link to="/status-pages/new" className={buttonClasses.primary}>
                <Plus size={16} />
                New status page
              </Link>
            )
          }
        />

        {notice && (
          <div className="mb-4">
            <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
              {notice.text}
            </InlineAlert>
          </div>
        )}

        {loading ? (
          <LoadingState label="Loading status pages…" />
        ) : error ? (
          <ErrorState title="Status pages couldn't be loaded" message={error} onRetry={() => void reload()} />
        ) : pages.length === 0 ? (
          <EmptyState
            icon={<Globe size={26} />}
            title="No status pages yet"
            message="Create a public page so customers can check your service status without contacting you."
            action={
              editable ? (
                <Link to="/status-pages/new" className={buttonClasses.primary}>
                  <Plus size={16} />
                  New status page
                </Link>
              ) : undefined
            }
          />
        ) : (
          <ul className="space-y-3">
            {pages.map((page) => {
              const platformCount = page.groups.reduce((sum, g) => sum + g.monitor_ids.length, 0);
              return (
                <li key={page.id} className={`${cardClass} flex flex-col gap-3 p-5 sm:flex-row sm:items-center`}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-gray-900 dark:text-white">{page.title}</p>
                    <p className="mt-0.5 truncate text-sm text-gray-500 dark:text-gray-400">
                      /status/{page.slug}
                      {page.custom_domain && ` · ${page.custom_domain}`} · {page.groups.length} group
                      {page.groups.length === 1 ? '' : 's'}, {platformCount} platform{platformCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-3 text-sm font-medium">
                    <a
                      href={`/status/${page.slug}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                    >
                      View public page
                      <ExternalLink size={13} />
                    </a>
                    {editable && (
                      <button
                        type="button"
                        onClick={() => navigate(`/status-pages/${page.id}/edit`)}
                        className="text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                      >
                        Edit
                      </button>
                    )}
                    {deletable && (
                      <button
                        type="button"
                        disabled={busyId === page.id}
                        onClick={() => void handleDelete(page)}
                        className="text-red-600 hover:text-red-500 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
