export const formatDate = (dateString: string | null | undefined): string =>
  dateString
    ? new Date(dateString).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';

export const validateClientForm = (data: { name: string; url: string }): { valid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};
  if (!data.name.trim()) errors.name = 'Enter a name for this client.';
  else if (data.name.trim().length > 255) errors.name = 'Name must be 255 characters or fewer.';
  const url = data.url.trim();
  if (!url) errors.url = 'Enter the project URL.';
  else {
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) errors.url = 'Enter a valid http:// or https:// URL.';
    } catch {
      errors.url = 'Enter a valid URL, e.g. https://example.com.';
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
};
