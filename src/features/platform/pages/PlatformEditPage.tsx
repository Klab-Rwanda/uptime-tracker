import { useNavigate, useParams } from 'react-router-dom';
import { usePlatform } from '../hooks/usePlatform';
import { platformService } from '../services/platformService';
import { PlatformForm } from '../components/PlatformForm';
import { ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';

export const PlatformEditPage = () => {
  const { platformId = '' } = useParams<{ platformId: string }>();
  const navigate = useNavigate();
  const { platform, loading, error, reload } = usePlatform(platformId);

  if (loading) return <LoadingState label="Loading monitor…" />;

  if (error || !platform) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState
          title="Platform unavailable"
          message={error ?? 'This platform could not be found. It may have been deleted.'}
          onRetry={error ? () => void reload() : undefined}
          action={
            <button type="button" onClick={() => navigate('/monitor')} className={buttonClasses.secondary}>
              Back to monitors
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <PageHeader title={`Edit monitor: ${platform.name}`} description="Changes apply from the next scheduled check." />
        <div className={`${cardClass} p-6`}>
          <PlatformForm
            initialData={{
              name: platform.name,
              url: platform.url,
              clientId: platform.clientId,
              monitoringInterval: platform.monitoringInterval,
              timeoutSeconds: platform.timeoutSeconds,
              notificationChannelIds: platform.notificationChannelIds,
              checkType: platform.checkType,
              retries: platform.retries,
              retryIntervalSeconds: platform.retryIntervalSeconds,
              method: platform.method ?? 'GET',
              acceptedStatusCodes: platform.acceptedStatusCodes?.join(', ') ?? '',
              expectedKeyword: platform.expectedKeyword ?? '',
            }}
            lockCheckType
            submitLabel="Save changes"
            onSubmit={async (data) => {
              await platformService.updatePlatform(platformId, data);
              navigate(`/monitor/${platformId}`);
            }}
            onCancel={() => navigate(`/monitor/${platformId}`)}
          />
        </div>
      </div>
    </div>
  );
};
