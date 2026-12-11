import { validateHttpUrl, validateRequiredText } from '../../../validation/rules.mjs';

export const formatDate = (dateString: string | null | undefined): string =>
  dateString
    ? new Date(dateString).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';

export const validateClientForm = (data: { name: string; url: string }): { valid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};
  const nameError = validateRequiredText(data.name, 'Name', 255);
  if (nameError) errors.name = nameError;
  const url = data.url.trim();
  const urlError = validateHttpUrl(url);
  if (urlError) errors.url = !url ? 'Enter the project URL.' : urlError;
  return { valid: Object.keys(errors).length === 0, errors };
};

