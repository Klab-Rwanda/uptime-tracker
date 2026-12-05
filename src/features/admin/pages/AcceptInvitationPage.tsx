import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { organizationsService, roleLabel } from '../../client/services/organizationsService';
import { setActiveOrganizationId } from '../../../services/organizationStore';
import { ApiError, getUserMessage } from '../../../services/apiClient';
import { AuthLayout } from '../../auth/components/AuthLayout';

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
    <AuthLayout footer={<Link className="auth-link" to="/dashboard">Return to workspace</Link>}>
      <div className="text-center">
        {state.kind === 'working' && (
          <div role="status" aria-live="polite"><Loader2 size={32} className="mx-auto animate-spin text-indigo-600" /><p className="mt-4 text-sm">Accepting your invitation…</p></div>
        )}

        {state.kind === 'done' && (
          <>
            <CheckCircle2 size={40} className="mx-auto text-green-600" />
            <h1 className="mt-4">You've joined {state.organizationName}</h1>
            <p className="mt-2 text-sm">Your role is {roleLabel(state.role)}.</p>
            <button type="button" onClick={() => navigate('/dashboard', { replace: true })} className="auth-primary-button mt-6">
              Go to dashboard
            </button>
          </>
        )}

        {state.kind === 'error' && (
          <>
            <XCircle size={40} className="mx-auto text-red-600" />
            <h1 className="mt-4">Invitation couldn't be accepted</h1>
            <p className="mt-2 text-sm">{state.message}</p>
            <Link to="/dashboard" className="auth-primary-button mt-6">
              Go to dashboard
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
};
