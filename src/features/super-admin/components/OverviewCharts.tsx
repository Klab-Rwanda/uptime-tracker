import { useMemo } from 'react';
import { InlineAlert } from '../../../components/ui/Feedback';
import { cardClass } from '../../../components/ui/styles';
import { countByWeek } from '../utils/charts';
import type { loadEverything } from '../utils/loadEverything';
import { TopOrganizationsChart } from './TopOrganizationsChart';
import { WeeklyChart } from './WeeklyChart';

const WEEKS = 12;

export const OverviewCharts = ({ data }: { data: Awaited<ReturnType<typeof loadEverything>> }) => {
  const { organizations, users } = data;
  const organizationWeeks = useMemo(() => countByWeek(organizations.items.map((org) => org.created_at), WEEKS), [organizations]);
  const userWeeks = useMemo(() => countByWeek(users.items.map((user) => user.created_at), WEEKS), [users]);
  const partial = [organizations, users].some((list) => !list.complete);

  return (
    <div className="space-y-6">
      {partial && (
        <InlineAlert tone="info">
          These charts are incomplete. They cover {organizations.items.length.toLocaleString()} of {organizations.total.toLocaleString()} organizations
          and {users.items.length.toLocaleString()} of {users.total.toLocaleString()} users.
        </InlineAlert>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className={`${cardClass} p-6`}>
          <WeeklyChart title="New organizations" noun={['organization', 'organizations']} weeks={organizationWeeks} />
        </section>
        <section className={`${cardClass} p-6`}>
          <WeeklyChart title="New users" noun={['user', 'users']} weeks={userWeeks} />
        </section>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">Weeks start on Monday. Deleted organizations and users aren't counted.</p>
      <section className={`${cardClass} p-6`}>
        <TopOrganizationsChart organizations={organizations.items} />
      </section>
    </div>
  );
};
