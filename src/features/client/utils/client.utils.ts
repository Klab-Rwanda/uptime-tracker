export const formatDate = (dateString: string | null | undefined): string =>
  dateString
    ? new Date(dateString).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';

export const validateClientForm = (data: { name: string }): { valid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};
  if (!data.name.trim()) errors.name = 'Enter a name for this client.';
  else if (data.name.trim().length > 255) errors.name = 'Name must be 255 characters or fewer.';
  return { valid: Object.keys(errors).length === 0, errors };
};
