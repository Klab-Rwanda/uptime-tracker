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
        <PageHeader title="Create project" description="Create a project, then add one or more monitors to it." />
        <div className={`${cardClass} p-6`}>
          <ClientForm
            previewOnly
            submitLabel="Create project"
            onSubmit={async (data) => {
              const client = await clientService.createClient(data);
              navigate(`/projects/${client.id}`);
            }}
            onCancel={() => navigate('/projects')}
          />
        </div>
      </div>
    </div>
  );
};
