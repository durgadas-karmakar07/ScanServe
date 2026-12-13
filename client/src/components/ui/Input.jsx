// Text input with a visible label above (Design.md: no placeholder-only labels), an optional
// hint and an error message, both linked for screen readers. trailing: a button inside the right
// end of the field (the eye in PasswordInput); the text keeps clear of it.
export default function Input({ id, label, hint, error, trailing, ...props }) {
  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const field = (
    <input
      id={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      className={`min-h-13 w-full rounded-xl border bg-surface text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${trailing ? 'pr-14 pl-4' : 'px-4'} ${error ? 'border-danger' : 'border-border'}`}
      {...props}
    />
  );

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {trailing ? (
        <div className="relative">
          {field}
          {trailing}
        </div>
      ) : (
        field
      )}
      {hint && (
        <p id={hintId} className="text-sm break-words text-text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
