import type { ReactNode, SelectHTMLAttributes } from 'react'
import { forwardRef } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface FormFieldProps {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}

/** Label + input + error message, used by all forms. */
export function FormField({ label, htmlFor, error, hint, children, className }: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Native <select> styled like the shadcn inputs. Native selects are accessible,
 * work well on mobile and plug directly into react-hook-form's register().
 */
export const NativeSelect = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function NativeSelect({ className, children, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={cn(
          'h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50',
          className,
        )}
        {...props}
      >
        {children}
      </select>
    )
  },
)

interface CheckboxGroupProps<T extends string> {
  options: readonly T[]
  value: T[]
  onChange: (value: T[]) => void
  idPrefix: string
  columns?: 1 | 2 | 3
}

/** Multi-select as a list of checkboxes (skills, certifications, areas). */
export function CheckboxGroup<T extends string>({
  options,
  value,
  onChange,
  idPrefix,
  columns = 2,
}: CheckboxGroupProps<T>) {
  const toggle = (option: T, checked: boolean) =>
    onChange(checked ? [...value, option] : value.filter((v) => v !== option))

  return (
    <div
      className={cn(
        'grid gap-2',
        columns === 1 && 'grid-cols-1',
        columns === 2 && 'sm:grid-cols-2',
        columns === 3 && 'sm:grid-cols-3',
      )}
    >
      {options.map((option) => {
        const id = `${idPrefix}-${option.replace(/\W+/g, '-')}`
        return (
          <label key={option} htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox id={id} checked={value.includes(option)} onCheckedChange={(c) => toggle(option, c === true)} />
            {option}
          </label>
        )
      })}
    </div>
  )
}
