import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { getUserMessage } from '../../../services/apiClient';
import { InlineAlert } from '../../../components/ui/Feedback';
import { buttonClasses, inputClass } from '../../../components/ui/styles';

interface ModalProps {
  title: string;
  description?: ReactNode;
  submitLabel: string;
  danger?: boolean;
  submitDisabled?: boolean;
  errorMessage: string;
  /** Throw to keep the dialog open and show the error. */
  onSubmit: () => Promise<void>;
  onClose: () => void;
  children?: ReactNode;
}

/** A dialog with a form. Uses <dialog> for focus trapping and Escape. */
export const Modal = ({
  title,
  description,
  submitLabel,
  danger = false,
  submitDisabled = false,
  errorMessage,
  onSubmit,
  onClose,
  children,
}: ModalProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || submitDisabled) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit();
    } catch (err) {
      setError(getUserMessage(err, errorMessage));
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-left shadow-xl backdrop:bg-black/50 dark:border-gray-700 dark:bg-gray-800"
    >
      <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
        <div>
          <h2 id={titleId} className="text-lg font-semibold text-gray-900 dark:text-white">
            {title}
          </h2>
          {description && <div className="mt-1 text-sm text-gray-600 dark:text-gray-300">{description}</div>}
        </div>
        {error && <InlineAlert tone="error">{error}</InlineAlert>}
        {children}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} disabled={busy} className={buttonClasses.secondary}>
            Cancel
          </button>
          <button type="submit" disabled={busy || submitDisabled} className={danger ? buttonClasses.danger : buttonClasses.primary}>
            {busy ? 'Please wait…' : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export const Field = ({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (id: string) => ReactNode;
}) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
    </div>
  );
};

/** Confirms a permanent action by asking for the exact name or email. */
export const TypeToConfirm = ({
  expected,
  value,
  onChange,
}: {
  expected: string;
  value: string;
  onChange: (value: string) => void;
}) => (
  <Field label={`Type “${expected}” to confirm`}>
    {(id) => (
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" spellCheck={false} className={inputClass} />
    )}
  </Field>
);
