import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MultiCheckMonitorForm } from '../components/MultiCheckMonitorForm';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { useAllClients } from '../../client/hooks/useClients';

export const PlatformAddPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { clients, loading, error, reload } = useAllClients();

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Create monitor" description="A monitor is a check (HTTP, TCP, DNS or SDK) that runs against a project." />
        <div className={`${cardClass} p-6`}>
          {loading ? <LoadingState label="Loading projects…" /> : error ? (
            <ErrorState title="Projects couldn't be loaded" message={error} onRetry={() => void reload()} />
          ) : clients.length === 0 ? (
            <div className="space-y-5">
              <EmptyState title="Create a project first to start monitoring." />
              <div className="flex justify-center">
                <Link to="/projects" className={buttonClasses.primary}>Create project</Link>
              </div>
            </div>
          ) : <MultiCheckMonitorForm projects={clients} initialProjectId={searchParams.get('projectId')} onCancel={() => navigate('/monitor')} onCreated={(projectId) => navigate(`/projects/${projectId}`)}/>}
        </div>
      </div>
    </div>
  );
};
