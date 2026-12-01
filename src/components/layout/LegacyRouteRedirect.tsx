import { Navigate, useLocation } from 'react-router-dom';

export const LegacyRouteRedirect = ({ from, to }: { from: string; to: string }) => {
  const { pathname } = useLocation();
  return <Navigate replace to={pathname.replace(new RegExp(`^${from}(?=/|$)`), to)} />;
};
