import { forwardRef } from "react";

interface Props extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

const TextArea = forwardRef<HTMLTextAreaElement, Props>(function TextArea(
  { label, error, id, className = "", ...rest },
  ref,
) {
  const tid = id ?? `ta-${Math.random().toString(36).slice(2, 9)}`;
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={tid} className="text-sm font-medium text-slate-800">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={tid}
        aria-invalid={!!error || undefined}
        className={`min-h-[6rem] rounded border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
          error ? "border-red-500" : "border-slate-300"
        } ${className}`}
        {...rest}
      />
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
});

export default TextArea;
