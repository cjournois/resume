import type React from 'react';

export type SectionProps = React.HTMLAttributes<HTMLDivElement>;

export const Section = ({ className, ...props }: SectionProps) => {
	return (
		<section
			className={[
				'flex min-h-0 flex-col gap-y-2.5 border-t border-border/70 pt-5 first:border-t-0 first:pt-0 sm:gap-y-3 sm:pt-6 print:gap-y-1 print:border-t-0 print:pt-0',
				className,
			]
				.filter(Boolean)
				.join(' ')}
			{...props}
		/>
	);
};
