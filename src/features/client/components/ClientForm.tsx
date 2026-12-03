import { useState, type FormEvent } from 'react';
import type { ClientFormData } from '../types/client.types';
import { validateClientForm } from '../utils/client.utils';
import { getFieldErrors, getUserMessage } from '../../../services/apiClient';
import { InlineAlert } from '../../../components/ui/Feedback';
import { buttonClasses, inputClass } from '../../../components/ui/styles';

interface ClientFormProps {
  initialData?: ClientFormData;
  submitLabel?: string;
  previewOnly?: boolean;
  onSubmit: (data: ClientFormData) => Promise<void>;
  onCancel: () => void;
}

export const ClientForm = ({ initialData, submitLabel = 'Save project', previewOnly = false, onSubmit, onCancel }: ClientFormProps) => {
  const [name, setName] = useState(initialData?.name ?? '');
  const [url, setUrl] = useState(initialData?.url ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const { valid, errors } = validateClientForm({ name, url });
    setNameError(errors.name ?? null);
    setUrlError(errors.url ?? null);
    if (!valid) return;

    setSaving(true);
    try {
      await onSubmit({ name: name.trim(), url: url.trim() });
    } catch (err) {
      const fieldErrors = getFieldErrors(err, { name: 'name' });
      if (fieldErrors.name) setNameError(fieldErrors.name);
      if (fieldErrors.url) setUrlError(fieldErrors.url);
      if (!fieldErrors.name && !fieldErrors.url) setFormError(getUserMessage(err, 'We could not save this client. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {previewOnly && <InlineAlert tone="info">Project URL saving is a UI preview until the backend adds URL support. No project changes will be sent.</InlineAlert>}
      {formError && <InlineAlert tone="error">{formError}</InlineAlert>}
      <div>
        <label htmlFor="client-name" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Project name
        </label>
        <input
          id="client-name"
          type="text"
          autoFocus
          maxLength={255}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setNameError(null);
          }}
          className={`${inputClass} ${nameError ? 'border-red-300 focus:border-red-500 focus:ring-red-100' : ''}`}
          placeholder="e.g. Acme website"
          aria-invalid={!!nameError}
        />
        {nameError ? (
          <p className="mt-1.5 text-xs text-red-600">{nameError}</p>
        ) : (
          <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
            Add the website or service URL once, then attach monitors to this project.
          </p>
        )}
      </div>
      <div>
        <label htmlFor="client-url" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Project URL</label>
        <input
          id="client-url"
          type="url"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={url}
          onChange={(event) => { setUrl(event.target.value); setUrlError(null); }}
          className={`${inputClass} ${urlError ? 'border-red-300 focus:border-red-500 focus:ring-red-100' : ''}`}
          placeholder="https://example.com"
          aria-invalid={!!urlError}
        />
        {urlError && <p className="mt-1.5 text-xs text-red-600">{urlError}</p>}
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-6 dark:border-gray-700">
        <button type="button" onClick={onCancel} className={buttonClasses.secondary}>
          Cancel
        </button>
        <button type="submit" disabled={saving || previewOnly} className={buttonClasses.primary}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
};
