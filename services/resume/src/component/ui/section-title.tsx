import type { ReactNode } from 'react';

interface SectionTitleProps {
	readonly id: string;
	readonly children: ReactNode;
}

export const SectionTitle = ({ id, children }: SectionTitleProps) => (
	<h2
		className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground/60 print:break-after-avoid print:tracking-normal print:text-(--resume-print-accent)"
		id={id}
	>
		{children}
	</h2>
);
