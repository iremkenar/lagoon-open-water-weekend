'use client';

import { Button } from '@lagoon/ui';
import { useId, useState, type FormEvent } from 'react';
import { copy } from '../copy';
import { fieldClasses } from './classes';
import { useOperatorToken } from './EditorProviders';

export function TokenForm() {
  const { rejected, submit } = useOperatorToken();
  const [value, setValue] = useState('');
  const inputId = useId();
  const hintId = useId();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (value !== '') submit(value);
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-4">
      <div className="space-y-2">
        <label htmlFor={inputId} className="block font-bold">
          {copy.editor.token.label}
        </label>
        <input
          id={inputId}
          type="password"
          autoComplete="off"
          aria-describedby={hintId}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={fieldClasses}
        />
        <p id={hintId} className="text-fg-muted">
          {copy.editor.token.hint}
        </p>
      </div>
      {rejected ? <p role="alert">{copy.editor.token.rejected}</p> : null}
      <Button type="submit">{copy.editor.token.submit}</Button>
    </form>
  );
}
