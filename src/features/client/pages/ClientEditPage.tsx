import { useNavigate, useParams } from 'react-router-dom';
import { useClient } from '../hooks/useClient';
import { clientService } from '../services/clientService';
import { ClientForm } from '../components/ClientForm';
import { ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';

export const ClientEditPage = () => {
  const navigate = useNavigate();
  const { clientId = '' } = useParams();
  const { client, loading, error, reload } = useClient(clientId);

  if (loading) return <LoadingState label="Loading project…" />;

  if (error || !client) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <ErrorState
          title="Project unavailable"
          message={error ?? 'This project could not be found. It may have been deleted.'}
          onRetry={error ? () => void reload() : undefined}
          action={
            <button type="button" onClick={() => navigate('/projects')} className={buttonClasses.secondary}>
              Back to projects
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <PageHeader title={`Edit project: ${client.name}`} />
        <div className={`${cardClass} p-6`}>
          <ClientForm
            initialData={{ name: client.name, url: client.url ?? '' }}
            previewOnly
            submitLabel="Save changes"
            onSubmit={async (data) => {
              await clientService.updateClient(clientId, data);
              navigate(`/projects/${clientId}`);
            }}
            onCancel={() => navigate(`/projects/${clientId}`)}
          />
        </div>
      </div>
    </div>
  );
};
