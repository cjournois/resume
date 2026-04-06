'use client';

import * as React from 'react';

import { cn } from '@/util/utils';

type ButtonVariant = 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

const baseClass =
  'inline-flex items-center justify-center whitespace-nowrap rounded-sm text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50';

const variantClass: Record<ButtonVariant, string> = {
	default: 'bg-primary text-primary-foreground hover:bg-primary/90',
	destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
	outline: 'border border-input bg-background text-foreground hover:bg-secondary',
	secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
	ghost: 'hover:bg-accent hover:text-accent-foreground',
	link: 'text-primary underline-offset-4 hover:underline',
};

const sizeClass: Record<ButtonSize, string> = {
	default: 'h-10 px-4 py-2',
	sm: 'h-9 rounded-md px-3',
	lg: 'h-11 rounded-md px-8',
	icon: 'h-10 w-10',
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly asChild?: boolean;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	({ className, variant = 'default', size = 'default', asChild = false, children, type, ...props }, ref) => {
		const computed = cn(baseClass, variantClass[variant], sizeClass[size], className);

		if (asChild && React.isValidElement(children)) {
			const child = children as React.ReactElement<{ className?: string }>;
			return React.cloneElement(child, {
				className: cn(child.props.className, computed),
			});
		}

		return (
			<button
				ref={ref}
				className={computed}
				{...props}
				type={type === 'submit' ? 'submit' : 'button'}
			>
				{children}
			</button>
		);
	},
);
Button.displayName = 'Button';

export { Button };
