import { Card } from '@cjournois/ui-components-ts';
import type { ReactNode } from 'react';

interface ResumeCardProps {
	readonly className?: string;
	readonly children: ReactNode;
}

export const ResumeCard = ({ className, children }: ResumeCardProps) => (
	<Card
		className={['print:overflow-visible print:border-none print:bg-transparent print:shadow-none', className]
			.filter(Boolean)
			.join(' ')}
		padding="none"
	>
		<div className="p-2 print:p-0">{children}</div>
	</Card>
);
