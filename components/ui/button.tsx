import * as React from "react"

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
    size?: 'default' | 'sm' | 'lg' | 'icon'
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = 'default', size = 'default', ...props }, ref) => {
        const baseStyles = "inline-flex items-center justify-center rounded-xl text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]"

        const variants = {
            default: "bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-active)] shadow-sm",
            destructive: "bg-[var(--color-error)] text-white hover:opacity-90 shadow-sm",
            outline: "border border-[var(--color-hairline)] bg-transparent hover:bg-[var(--color-surface-strong)] text-[var(--color-ink)] hover:border-[var(--color-hairline-strong)]",
            secondary: "bg-[var(--color-surface-strong)] text-[var(--color-ink)] hover:bg-[var(--color-hairline)] border border-[var(--color-hairline)]",
            ghost: "hover:bg-[var(--color-surface-strong)] text-[var(--color-body)] hover:text-[var(--color-ink)]",
            link: "underline-offset-4 hover:underline text-[var(--color-primary)]",
        }

        const sizes = {
            default: "min-h-[44px] py-2.5 px-5 text-sm",
            sm: "min-h-[36px] py-1.5 px-3 text-xs rounded-lg",
            lg: "min-h-[48px] py-3 px-8 text-base",
            icon: "h-11 w-11 min-h-[44px] min-w-[44px] p-0 flex items-center justify-center rounded-lg",
        }

        const combinedClassName = `${baseStyles} ${variants[variant]} ${sizes[size]} ${className || ""}`

        return (
            <button
                className={combinedClassName}
                ref={ref}
                {...props}
            />
        )
    }
)
Button.displayName = "Button"

export { Button }
