import type * as React from 'react';

import { cn } from '@/util/utils';

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline';

const baseClass =
  'inline-flex items-center px-1.5 py-0.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-ring focus:ring-offset-1 text-nowrap';

const variantClass: Record<BadgeVariant, string> = {
	default: 'bg-transparent text-muted-foreground',
	secondary: 'bg-transparent text-muted-foreground',
	destructive: 'border-transparent bg-destructive text-destructive-foreground',
	outline: 'bg-transparent text-foreground',
};

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement> {
  readonly variant?: BadgeVariant;
}

const Badge = ({ className, variant = 'default', ...props }: BadgeProps) => {
	return (
		<div
			className={cn(baseClass, variantClass[variant], className)}
			{...props}
		/>
	);
};

export { Badge };
