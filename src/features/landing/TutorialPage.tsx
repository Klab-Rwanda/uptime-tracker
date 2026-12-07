import { Link } from 'react-router-dom';
import { C, Checklist, DocsLayout, Note, Section, Steps, Table, UI } from './DocsLayout';

const SECTIONS = [
  ['overview', 'Before you start'],
  ['account', '1. Create your account'],
  ['organization', '2. Set up your organization'],
  ['project', '3. Add a project'],
  ['monitors', '4. Add monitors'],
  ['alerts', '5. Set up alerts'],
  ['incidents', '6. Handle incidents'],
  ['status-page', '7. Publish a status page'],
  ['maintenance', '8. Plan maintenance'],
  ['team', '9. Invite your team'],
  ['api-keys', '10. Automate with API keys'],
  ['checklist', 'Launch checklist'],
] as const;

const link = 'landing-focus rounded font-semibold text-[var(--pm-blue)] underline-offset-4 hover:underline';

/** Public, step-by-step guide from a new account to a fully monitored project. */
export const TutorialPage = () => (
  <DocsLayout
    pageTitle="Project tutorial"
    eyebrow="Project tutorial"
    heading="From sign-up to a fully monitored project"
    intro={
      <p>
        This guide walks you through setting up PulseMonitor for a real service: an account, a project, the checks that watch it, the people who hear about problems, and the page your customers see. Plan for about 15 minutes.
      </p>
    }
    sections={SECTIONS}
    cta={{ title: 'Ready to set up your first project?', text: 'Create an account and follow the steps above. You can come back to this guide at any time.' }}
  >
    <Section id="overview" title="Before you start">
      <p>Have these at hand. Everything else is created along the way.</p>
      <Checklist
        items={[
          'An email address you can open, for the verification code',
          'The web address of the service you want to watch, such as https://shop.example.com',
          'Optional: where alerts should go, such as a team email address or a Slack incoming webhook URL',
        ]}
      />
      <p>Here is how the pieces fit together:</p>
      <Table
        head={['Term', 'What it is']}
        rows={[
          [<UI key="o">Organization</UI>, 'Your team’s workspace. It holds your projects, people, alert channels and status pages.'],
          [<UI key="p">Project</UI>, 'One service you look after, with its own URL. For example, “Acme website”.'],
          [<UI key="m">Monitor</UI>, 'One check on a project, such as “is the homepage answering?”. A project can have several.'],
          [<UI key="i">Incident</UI>, 'Opened when a monitor keeps failing. It records what happened until the service is back.'],
        ]}
      />
    </Section>

    <Section id="account" title="1. Create your account">
      <Steps
        items={[
          <>On the home page, select <UI>Start Free Trial</UI>.</>,
          <>Enter your email and choose a password of at least 12 characters.</>,
          <>Open the email PulseMonitor sends you and enter the 6-digit verification code.</>,
          <>Sign in with your new account.</>,
        ]}
      />
      <Note title="No code in your inbox?">
        <p>Check your spam folder first. On the verification screen you can ask for a new code.</p>
      </Note>
    </Section>

    <Section id="organization" title="2. Set up your organization">
      <p>The first time you sign in, PulseMonitor asks you to <UI>Create your organization</UI>. Use your company or team name. You become its owner.</p>
      <p>Everything you add from now on belongs to this organization, so your teammates see the same projects and incidents once you invite them in step 9.</p>
    </Section>

    <Section id="project" title="3. Add a project">
      <Steps
        items={[
          <>In the sidebar, open <UI>Projects</UI> and select <UI>Create project</UI>.</>,
          <>Give it a name your team will recognize, such as <C>Acme website</C>.</>,
          <>Enter the <UI>Project URL</UI>, for example <C>https://example.com</C>. Monitors in this project check this address.</>,
          <>Save the project.</>,
        ]}
      />
      <Note title="One project per service">
        <p>If your website and your API live at different addresses, add them as two projects. Each one then gets its own monitors, history and incidents.</p>
      </Note>
    </Section>

    <Section id="monitors" title="4. Add monitors">
      <p>A monitor is the check itself. Open <UI>Monitor</UI> in the sidebar, select <UI>Create monitor</UI> and choose your project. Under <UI>What should we check?</UI> select one or more check types:</p>
      <Table
        head={['Check', 'Use it for', 'It fails when']}
        rows={[
          [<UI key="h">HTTP(S)</UI>, 'Websites and APIs', 'The address doesn’t answer, answers with an unexpected status code, or is too slow'],
          [<UI key="t">TCP</UI>, 'Databases, mail servers and other services on a port, such as 5432', 'The port doesn’t accept a connection'],
          [<UI key="d">DNS</UI>, 'Your domain name', 'The domain stops resolving'],
          [<UI key="s">SDK</UI>, 'Cron jobs, workers and anything behind a firewall', 'Your code stops reporting, or reports a failure'],
        ]}
      />
      <p>Then choose the settings:</p>
      <ul className="list-disc space-y-2 pl-5">
        <li><UI>Monitor name</UI>: 2 to 60 characters, unique within the project, such as <C>Checkout API</C>.</li>
        <li><UI>Check frequency</UI>: from every 30 seconds to every hour. Every minute suits most public websites.</li>
        <li><UI>Send alerts to</UI>: the alert channels that hear about this monitor. You can add channels later in step 5.</li>
      </ul>
      <p>Under <UI>Advanced settings</UI> you can fine-tune an HTTP(S) check:</p>
      <Table
        head={['Setting', 'What it does']}
        rows={[
          [<UI key="r">Request method</UI>, 'How the address is requested, for example GET or HEAD.'],
          [<UI key="a">Accepted status codes</UI>, 'Which answers count as healthy, such as 200.'],
          [<UI key="c">Page must contain (optional)</UI>, 'A word that must appear on the page, such as “Welcome”. It catches error pages that still load.'],
          [<UI key="to">Timeout</UI>, 'How long to wait for an answer: 5, 10, 15 or 30 seconds.'],
          [<UI key="re">Retries</UI>, 'How many times to try again before the check counts as failed, so one slow moment doesn’t wake your team.'],
          [<UI key="tb">Time between retries</UI>, 'How long to wait between those tries, from 10 seconds to 5 minutes.'],
        ]}
      />
      <Note title="Watching a scheduled job?">
        <p>
          Choose <UI>SDK</UI>. You’ll need an API key (step 10), and you get a heartbeat token to call from your code. Copy it right away, because it may not be shown again. The{' '}
          <Link to="/docs/sdk" className={link}>SDK integration guide</Link> has ready-to-paste examples.
        </p>
      </Note>
      <p>Your new monitor appears on <UI>Overview</UI> and under <UI>Monitor</UI>. Every check it runs is listed under <UI>Check logs</UI>.</p>
    </Section>

    <Section id="alerts" title="5. Set up alerts">
      <p>Alerts tell your team the moment something changes. Open <UI>Notifications</UI> and add an alert channel:</p>
      <Table
        head={['Channel', 'You need']}
        rows={[
          [<UI key="e">Email</UI>, 'An email address, ideally a shared one such as your on-call team’s'],
          [<UI key="s">Slack</UI>, 'A Slack incoming webhook URL for the channel that should receive alerts'],
          [<UI key="w">Webhook</UI>, 'A URL on your own system that accepts the alert, for example to open a ticket'],
        ]}
      />
      <Steps
        items={[
          <>Give the channel a clear <UI>Name</UI>, such as <C>On-call team</C>.</>,
          <>Select <UI>Send test</UI> to make sure the alert really arrives.</>,
          <>Attach the channel to your monitors in their <UI>Send alerts to</UI> setting.</>,
        ]}
      />
      <p>Under <UI>Alert preferences</UI> you choose which updates you receive yourself.</p>
    </Section>

    <Section id="incidents" title="6. Handle incidents">
      <p>When a monitor keeps failing, PulseMonitor opens an incident and alerts the channels attached to it. You’ll find it under <UI>Incidents</UI>.</p>
      <Table
        head={['Status', 'What it means', 'What to do']}
        rows={[
          [<UI key="o">Open</UI>, 'Something is wrong and nobody has picked it up yet.', <>Select <UI>Acknowledge</UI> so your team knows someone is on it.</>],
          [<UI key="a">Acknowledged</UI>, 'Someone is investigating.', 'Add notes as you work, such as “Restarted the payment service”.'],
          [<UI key="r">Resolved</UI>, 'The service is back.', 'Read the timeline to understand what happened and how long it lasted.'],
        ]}
      />
      <p>Open an incident to see its <UI>Timeline</UI>, its <UI>Cause</UI>, its <UI>Duration</UI> and the <UI>Checks around this incident</UI>. Notes you add stay with the incident, so the whole story is in one place for the next person.</p>
    </Section>

    <Section id="status-page" title="7. Publish a status page">
      <p>A status page shows your customers what is working, so they don’t have to write to support to find out.</p>
      <Steps
        items={[
          <>Open <UI>Status pages</UI> and create a new page.</>,
          <>Set a <UI>Title</UI>, such as <C>Acme Status</C>.</>,
          <>Choose the <UI>Public address</UI>, such as <C>acme</C>. Your page is then available at <C>/status/acme</C>.</>,
          <>Add <UI>Groups</UI> such as “Website” and “API”, then <UI>Add monitor</UI> to each group.</>,
        ]}
      />
      <p>Visitors see the names and statuses you choose to show. They don’t see your URLs or error details.</p>
    </Section>

    <Section id="maintenance" title="8. Plan maintenance">
      <p>Planned work shouldn’t page your team. Open <UI>Maintenance</UI> and schedule a window before you start:</p>
      <Steps
        items={[
          <>Describe <UI>What’s happening?</UI>, such as <C>Database upgrade</C>.</>,
          <>Set when it <UI>Starts</UI> and <UI>Ends</UI>.</>,
          <>Choose the <UI>Affected platforms</UI>.</>,
          <>Keep <UI>Pause alerts during this window</UI> on, so failures don’t email or message your team while the work runs.</>,
        ]}
      />
      <p>Windows are listed as <UI>Upcoming</UI>, <UI>In progress</UI> and <UI>Past</UI>, and your status page shows the work as maintenance while it runs.</p>
    </Section>

    <Section id="team" title="9. Invite your team">
      <p>Open <UI>Team</UI>, select <UI>Invite a teammate</UI>, enter their email and choose a role. They get an email with a link to join your organization.</p>
      <Table
        head={['Role', 'Can do']}
        rows={[
          [<UI key="v">Viewer</UI>, 'See projects, monitors, incidents and logs without changing anything.'],
          [<UI key="e">Editor</UI>, 'Everything a viewer can, plus add and change projects and monitors and work on incidents.'],
          [<UI key="a">Administrator</UI>, 'Everything an editor can, plus manage the team and organization settings.'],
          [<UI key="o">Owner</UI>, 'The person who created the organization. Ownership can be transferred to someone else.'],
        ]}
      />
      <p>Invitations that haven’t been accepted yet are listed under <UI>Pending invitations</UI>. Changes to your workspace are recorded in the <UI>Activity log</UI>.</p>
    </Section>

    <Section id="api-keys" title="10. Automate with API keys">
      <p>API keys let your scripts, CI pipeline or SDK monitors talk to PulseMonitor without a personal login.</p>
      <Steps
        items={[
          <>Open <UI>API keys</UI> and create a key with a clear name, such as <C>CI pipeline</C>.</>,
          <>Under <UI>Permissions</UI>, give it only what it needs. For example, <C>monitors:read</C> lets it read monitors, and <C>monitors:write</C> lets it create and change them.</>,
          <>Copy the key and store it as a secret in the tool that uses it.</>,
        ]}
      />
      <Note title="Treat keys like passwords">
        <p>Never put a key in public code or in a browser. If one leaks, delete it and create a new one.</p>
      </Note>
    </Section>

    <Section id="checklist" title="Launch checklist">
      <p>Before you rely on PulseMonitor for a service, check that:</p>
      <Checklist
        items={[
          'The project has the right URL',
          'Each important page, API and port has its own monitor',
          'The check frequency matches how quickly you need to know',
          'At least one alert channel is attached to every monitor, and its test alert arrived',
          'Someone on your team knows to acknowledge incidents when they come in',
          'Your status page shows the services customers care about',
          'Your teammates are invited with the right roles',
        ]}
      />
      <p>
        Running scheduled jobs too? Continue with the <Link to="/docs/sdk" className={link}>SDK integration guide</Link>.
      </p>
    </Section>
  </DocsLayout>
);

export default TutorialPage;
