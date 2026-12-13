import { useId, useState, type FormEvent } from 'react';
import { plzHint, SIZE_MAX, SIZE_MIN, toGarden, toInput, validateGarden, type Garden, type GardenErrors, type GardenInput } from './model';

interface Props {
  garden?: Garden;
  onSave: (g: Garden) => void;
  onCancel?: () => void;
}

export function GardenForm({ garden, onSave, onCancel }: Props) {
  const [input, setInput] = useState<GardenInput>(() => toInput(garden));
  const [errors, setErrors] = useState<GardenErrors>({});
  const id = useId();
  const hint = plzHint(input.plz);

  const set = (key: keyof GardenInput) => (e: { target: { value: string } }) =>
    setInput((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateGarden(input);
    setErrors(errs);
    if (Object.keys(errs).length === 0) onSave(toGarden(input, garden));
  };

  const field = (key: keyof GardenInput, label: string, extra: Record<string, string | number> = {}, help?: string) => {
    const err = errors[key];
    const descId = `${id}-${key}-desc`;
    return (
      <div className="field">
        <label className="field-label" htmlFor={`${id}-${key}`}>{label}</label>
        <input
          id={`${id}-${key}`}
          value={input[key]}
          onChange={set(key)}
          aria-invalid={err ? true : undefined}
          aria-describedby={err || help ? descId : undefined}
          {...extra}
        />
        {err ? (
          <span id={descId} className="field-error">{err}</span>
        ) : help ? (
          <span id={descId} className="field-help">{help}</span>
        ) : null}
      </div>
    );
  };

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <h1>{garden ? 'Garten bearbeiten' : 'Neuen Garten anlegen'}</h1>
      <p className="muted">Mit den Maßen rechnet die App später Beete, Abstände und Schatten.</p>
      {field('name', 'Name', { placeholder: 'z. B. Hausgarten', autoComplete: 'off' })}
      <div className="field-row">
        {field('widthM', 'Breite (Ost–West) in m', { inputMode: 'decimal', placeholder: '12' }, `${SIZE_MIN} bis ${SIZE_MAX} m`)}
        {field('lengthM', 'Länge (Nord–Süd) in m', { inputMode: 'decimal', placeholder: '8' }, `${SIZE_MIN} bis ${SIZE_MAX} m`)}
      </div>
      {field('plz', 'Postleitzahl (optional)', { inputMode: 'numeric', maxLength: 5, placeholder: '79098', autoComplete: 'postal-code' })}
      {hint && !errors.plz && (
        <p className="hint" role="status">{hint}</p>
      )}
      <div className="actions">
        <button type="submit" className="btn primary">{garden ? 'Speichern' : 'Garten anlegen'}</button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>Abbrechen</button>
        )}
      </div>
    </form>
  );
}
