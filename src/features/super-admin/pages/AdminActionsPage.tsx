import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { useAdminData } from '../hooks/useAdminData';
import { actionReason, describeAction, formatDateTime } from '../utils/format';

const LIMIT = 50;

export const AdminActionsPage = () => {
  const { data, setData, error, reload } = useAdminData(
    () => superAdminApi.actions({ limit: LIMIT }),
    [],
    'We could not load admin activity. Please try again.',
  );
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const loadMore = async () => {
    if (!data?.next_before) return;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const next = await superAdminApi.actions({ limit: LIMIT, before: data.next_before });
      setData({ data: [...data.data, ...next.data], next_before: next.next_before });
    } catch (err) {
      setMoreError(getUserMessage(err, 'We could not load more activity. Please try again.'));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <>
      <PageHeader title="Admin activity" description="Changes made by super admins, newest first." />
      <section className={`${cardClass} p-6`}>
        {error ? (
          <ErrorState title="Activity couldn't be loaded" message={error} onRetry={() => void reload()} />
        ) : !data ? (
          <LoadingState label="Loading activity…" />
        ) : data.data.length === 0 ? (
          <EmptyState icon={<ClipboardList size={26} />} title="No admin activity yet" />
        ) : (
          <>
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {data.data.map((action) => {
                const reason = actionReason(action);
                return (
                  <li key={action.id} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white">{describeAction(action)}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        By {action.actor_email ?? 'a deleted account'}
                        {reason && ` · Reason: ${reason}`}
                      </p>
                    </div>
                    <time dateTime={action.created_at} className="shrink-0 text-xs text-gray-500 dark:text-gray-400">
                      {formatDateTime(action.created_at)}
                    </time>
                  </li>
                );
              })}
            </ul>
            {moreError && <InlineAlert tone="error">{moreError}</InlineAlert>}
            {data.next_before && (
              <div className="mt-4 flex justify-center">
                <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className={buttonClasses.secondary}>
                  {loadingMore ? 'Loading…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
};
