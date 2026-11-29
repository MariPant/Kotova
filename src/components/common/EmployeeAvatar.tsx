import { cn } from '@/lib/utils'
import { getInitials } from '@/services/employeeService'

/** Brand-compatible avatar colours (navy/blue family only). */
const AVATAR_COLORS = ['bg-primary', 'bg-secondary', 'bg-primary-hover', 'bg-brand-logo', 'bg-primary-deep']

/** Same name -> same colour, so an employee is recognisable everywhere. */
function colorFor(name: string): string {
  const hash = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return AVATAR_COLORS[hash % AVATAR_COLORS.length] as string
}

interface EmployeeAvatarProps {
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/** Initials avatar (the demo uses fictional people, so there are no photos). */
export function EmployeeAvatar({ name, size = 'md', className }: EmployeeAvatarProps) {
  const sizes = { sm: 'size-7 text-[11px]', md: 'size-9 text-xs', lg: 'size-14 text-lg' }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-heading font-bold text-white',
        sizes[size],
        colorFor(name),
        className,
      )}
    >
      {getInitials(name)}
    </span>
  )
}
