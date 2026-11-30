import { useNavigate } from 'react-router-dom';
import { platformService } from '../services/platformService';
import { PlatformForm } from '../components/PlatformForm';
import { PageHeader } from '../../../components/ui/Feedback';
import { cardClass } from '../../../components/ui/styles';

export const PlatformAddPage = () => {
  const navigate = useNavigate();

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Add platform" description="We'll check this URL on a schedule and alert you if it stops responding." />
        <div className={`${cardClass} p-6`}>
          <PlatformForm
            submitLabel="Add platform"
            onSubmit={async (data) => {
              const created = await platformService.createPlatform(data);
              navigate(`/platforms/${created.id}`);
            }}
            onCancel={() => navigate('/platforms')}
          />
        </div>
      </div>
    </div>
  );
};
