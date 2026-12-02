import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Activity, CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { organizationsService, roleLabel } from '../../client/services/organizationsService';
import { setActiveOrganizationId } from '../../../services/organizationStore';
import { ApiError, getUserMessage } from '../../../services/apiClient';
import { buttonClasses } from '../../../components/ui/styles';

type State =
  | { kind: 'working' }
  | { kind: 'done'; organizationName: string; role: string }
  | { kind: 'error'; message: string };

/**
 * Landing page for invitation emails. Accepts `?token=…` or `/:token`.
 * Requires sign-in (wrapped in ProtectedRoute), then joins the organization.
 */
export const AcceptInvitationPage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { token: pathToken } = useParams<{ token: string }>();
  const token = params.get('token') ?? pathToken ?? '';
  const [state, setState] = useState<State>({ kind: 'working' });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!token) {
      setState({ kind: 'error', message: 'This invitation link is incomplete. Open the link from your email again.' });
      return;
    }
    organizationsService
      .acceptInvitation(token)
      .then((result) => {
        setActiveOrganizationId(result.organization_id);
        setState({ kind: 'done', organizationName: result.organization_name, role: result.role });
      })
      .catch((err) => {
        const message =
          err instanceof ApiError && (err.status === 404 || err.status === 410 || err.status === 400)
            ? 'This invitation has expired, was cancelled, or was already used. Ask the person who invited you to send a new one.'
            : err instanceof ApiError && err.status === 403
              ? 'This invitation was sent to a different email address. Sign in with the invited email and try again.'
              : getUserMessage(err, 'We could not accept this invitation. Please try again.');
        setState({ kind: 'error', message });
      });
  }, [token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-900">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-6 flex items-center justify-center gap-2 text-gray-900 dark:text-white">
          <Activity size={20} className="text-indigo-600" />
          <span className="font-bold">PulseMonitor</span>
        </div>

        {state.kind === 'working' && (
          <>
            <Loader2 size={32} className="mx-auto animate-spin text-indigo-600" />
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-300">Accepting your invitation…</p>
          </>
        )}

        {state.kind === 'done' && (
          <>
            <CheckCircle2 size={40} className="mx-auto text-green-500" />
            <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">You've joined {state.organizationName}</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Your role is {roleLabel(state.role)}.</p>
            <button type="button" onClick={() => navigate('/dashboard', { replace: true })} className={`${buttonClasses.primary} mt-6 w-full`}>
              Go to dashboard
            </button>
          </>
        )}

        {state.kind === 'error' && (
          <>
            <XCircle size={40} className="mx-auto text-red-500" />
            <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">Invitation couldn't be accepted</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{state.message}</p>
            <Link to="/dashboard" className={`${buttonClasses.secondary} mt-6 w-full`}>
              Go to dashboard
            </Link>
          </>
        )}
      </div>
    </div>
  );
};
