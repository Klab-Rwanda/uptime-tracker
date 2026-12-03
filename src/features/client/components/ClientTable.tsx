import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check } from 'lucide-react';
import type { Client } from '../types/client.types';

interface ClientTableProps {
  clients: Client[];
  busyId?: string | null;
  canEdit?: boolean;
  onEdit: (id: string) => void;
  onDelete: (client: Client) => void;
}

const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400';
const td = 'whitespace-nowrap px-4 py-3 text-sm';

export const ClientTable = ({ clients, busyId, canEdit = true, onEdit, onDelete }: ClientTableProps) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => current === id ? null : current), 1500);
    } catch { /* Clipboard access may be unavailable outside a secure browser context. */ }
  };
  return (
  <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
      <thead className="bg-gray-50 dark:bg-gray-900/50">
        <tr>
          <th scope="col" className={th}>Name</th>
          <th scope="col" className={th}>Project ID</th>
          <th scope="col" className={th}>URL</th>
          <th scope="col" className={th}>Monitors</th>
          <th scope="col" className={th}>Health</th>
          <th scope="col" className="relative px-4 py-3">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
        {clients.map((client) => (
          <tr key={client.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/40">
            <td className={td}>
              <Link to={`/projects/${client.id}`} className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                {client.name}
              </Link>
            </td>
            <td className={`${td} font-mono text-xs text-gray-500 dark:text-gray-400`}>
              <span className="inline-flex items-center gap-1.5">
                <span>{client.id}</span>
                <button type="button" onClick={() => void copyId(client.id)} aria-label={`Copy project ID for ${client.name}`} title="Copy project ID" className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
                  {copiedId === client.id ? <Check size={13} /> : <Copy size={13} />}
                </button>
              </span>
            </td>
            <td className={`${td} max-w-xs truncate text-gray-600 dark:text-gray-300`} title={client.url ?? undefined}>{client.url || '—'}</td>
            <td className={`${td} text-gray-600 dark:text-gray-300`}>{client.platformCount}</td>
            <td className={td}>
              {client.platformCount === 0 ? (
                <span className="text-gray-400">—</span>
              ) : (
                <span className="flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-green-700 dark:text-green-400">
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                    {client.onlineCount} online
                  </span>
                  {client.offlineCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                      <span className="h-2 w-2 rounded-full bg-red-500" />
                      {client.offlineCount} offline
                    </span>
                  )}
                </span>
              )}
            </td>
            <td className={`${td} text-right font-medium`}>
              {canEdit && (
                <div className="flex items-center justify-end gap-3">
                  <button type="button" onClick={() => onEdit(client.id)} className="text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === client.id}
                    onClick={() => onDelete(client)}
                    className="text-red-600 hover:text-red-500 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
  );
};
