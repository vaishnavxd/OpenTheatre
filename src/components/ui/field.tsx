import { cn } from "@/lib/utils";

const controlClass =
  "w-full rounded-xl bg-inset border border-line px-4 text-sm text-ink transition-colors placeholder:text-ink-3 hover:border-line-strong focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 aria-[invalid=true]:border-critical";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
  return <input className={cn(controlClass, "h-10", className)} {...props} />;
}

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, ...props }: TextareaProps) {
  return <textarea className={cn(controlClass, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export function Select({ className, children, ...props }: SelectProps) {
  return (
    <select className={cn(controlClass, "h-10 cursor-pointer pr-8 bg-inset", className)} {...props}>
      {children}
    </select>
  );
}

export function Label({
  className,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={cn("mb-1.5 block text-xs font-medium text-ink-2", className)} {...props}>
      {children}
    </label>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-1 text-critical">*</span>}
      </Label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-ink-3">{hint}</p>}
      {error && <p className="mt-1 text-[11px] font-medium text-critical">{error}</p>}
    </div>
  );
}

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  id,
  className,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-2.5 text-xs text-ink",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onCheckedChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 rounded-md border-line bg-inset text-accent accent-accent"
      />
      {(label || description) && (
        <span className="min-w-0 flex-1">
          {label && <span className="block font-medium">{label}</span>}
          {description && <span className="block text-[11px] text-ink-2">{description}</span>}
        </span>
      )}
    </label>
  );
}
