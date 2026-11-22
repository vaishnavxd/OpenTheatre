import { cn } from "@/lib/utils";

const controlClass =
  "w-full rounded-xl bg-[#141519] border border-[#28292e] px-4 text-sm text-[#e8e3da] transition-colors placeholder:text-[#65625c] hover:border-[#383a42] focus:border-[#0059bb] focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 aria-[invalid=true]:border-[#f26a4b]";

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
    <select className={cn(controlClass, "h-10 cursor-pointer pr-8 bg-[#141519]", className)} {...props}>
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
    <label className={cn("mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#8e8a83]", className)} {...props}>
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
        {required && <span className="ml-1 text-[#f26a4b]">*</span>}
      </Label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-[#65625c]">{hint}</p>}
      {error && <p className="mt-1 text-[11px] font-medium text-[#f26a4b]">{error}</p>}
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
        "flex cursor-pointer items-start gap-2.5 text-xs text-[#e8e3da]",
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
        className="mt-0.5 h-4 w-4 rounded-md border-[#28292e] bg-[#141519] text-[#0059bb] accent-[#0059bb]"
      />
      {(label || description) && (
        <span className="min-w-0 flex-1">
          {label && <span className="block font-medium">{label}</span>}
          {description && <span className="block text-[11px] text-[#8e8a83]">{description}</span>}
        </span>
      )}
    </label>
  );
}
