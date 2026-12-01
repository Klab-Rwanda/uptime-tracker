import { useState, type FormEvent } from 'react';
import type { ClientFormData } from '../types/client.types';
import { validateClientForm } from '../utils/client.utils';
import { getFieldErrors, getUserMessage } from '../../../services/apiClient';
import { InlineAlert } from '../../../components/ui/Feedback';
import { buttonClasses, inputClass } from '../../../components/ui/styles';

interface ClientFormProps {
  initialData?: ClientFormData;
  submitLabel?: string;
  onSubmit: (data: ClientFormData) => Promise<void>;
  onCancel: () => void;
}

export const ClientForm = ({ initialData, submitLabel = 'Save project', onSubmit, onCancel }: ClientFormProps) => {
  const [name, setName] = useState(initialData?.name ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const { valid, errors } = validateClientForm({ name });
    setNameError(errors.name ?? null);
    if (!valid) return;

    setSaving(true);
    try {
      await onSubmit({ name: name.trim() });
    } catch (err) {
      const fieldErrors = getFieldErrors(err, { name: 'name' });
      if (fieldErrors.name) setNameError(fieldErrors.name);
      else setFormError(getUserMessage(err, 'We could not save this client. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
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
            Group related monitors under a project. A project URL cannot be saved until the API supports it.
          </p>
        )}
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-6 dark:border-gray-700">
        <button type="button" onClick={onCancel} className={buttonClasses.secondary}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={buttonClasses.primary}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
};
