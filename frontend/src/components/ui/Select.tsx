import { forwardRef } from "react";

interface Props extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

const Select = forwardRef<HTMLSelectElement, Props>(function Select(
  { label, error, id, className = "", children, ...rest },
  ref,
) {
  const sid = id ?? `sel-${Math.random().toString(36).slice(2, 9)}`;
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={sid} className="text-sm font-medium text-slate-800">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={sid}
        aria-invalid={!!error || undefined}
        className={`h-11 rounded border px-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
          error ? "border-red-500" : "border-slate-300"
        } ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
});

export default Select;
