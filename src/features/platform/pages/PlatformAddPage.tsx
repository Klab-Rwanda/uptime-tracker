import { useNavigate, useSearchParams } from 'react-router-dom';
import { platformService } from '../services/platformService';
import { PlatformForm } from '../components/PlatformForm';
import { InlineAlert, PageHeader } from '../../../components/ui/Feedback';
import { cardClass } from '../../../components/ui/styles';

export const PlatformAddPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Create monitor" description="Choose a project and target. Monitoring starts after you save." />
        <div className={`${cardClass} p-6`}>
          <div className="mb-5">
            <InlineAlert tone="info">The API does not expose a project URL yet. Enter the monitor target below.</InlineAlert>
          </div>
          <PlatformForm
            initialData={{ clientId: searchParams.get('projectId') }}
            requireProject
            submitLabel="Start monitoring"
            onSubmit={async (data) => {
              const created = await platformService.createPlatform(data);
              navigate(`/monitor/${created.id}`);
            }}
            onCancel={() => navigate('/monitor')}
          />
        </div>
      </div>
    </div>
  );
};
