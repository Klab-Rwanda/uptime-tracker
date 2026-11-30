import { useNavigate } from 'react-router-dom';
import { clientService } from '../services/clientService';
import { ClientForm } from '../components/ClientForm';
import { PageHeader } from '../../../components/ui/Feedback';
import { cardClass } from '../../../components/ui/styles';

export const ClientAddPage = () => {
  const navigate = useNavigate();
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Add client" description="You can assign platforms to this client after it's created." />
        <div className={`${cardClass} p-6`}>
          <ClientForm
            submitLabel="Add client"
            onSubmit={async (data) => {
              const client = await clientService.createClient(data);
              navigate(`/clients/${client.id}`);
            }}
            onCancel={() => navigate('/clients')}
          />
        </div>
      </div>
    </div>
  );
};
