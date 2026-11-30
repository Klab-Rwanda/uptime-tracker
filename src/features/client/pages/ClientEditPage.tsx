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

  if (loading) return <LoadingState label="Loading client…" />;

  if (error || !client) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <ErrorState
          title="Client unavailable"
          message={error ?? 'This client could not be found. It may have been deleted.'}
          onRetry={error ? () => void reload() : undefined}
          action={
            <button type="button" onClick={() => navigate('/clients')} className={buttonClasses.secondary}>
              Back to clients
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <PageHeader title={`Rename ${client.name}`} />
        <div className={`${cardClass} p-6`}>
          <ClientForm
            initialData={{ name: client.name }}
            submitLabel="Save changes"
            onSubmit={async (data) => {
              await clientService.updateClient(clientId, data);
              navigate(`/clients/${clientId}`);
            }}
            onCancel={() => navigate(`/clients/${clientId}`)}
          />
        </div>
      </div>
    </div>
  );
};
