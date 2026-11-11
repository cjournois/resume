import { Section } from '@/component/ui/section';

interface SummaryProps {
	readonly sectionTitle: string;
	readonly summary: string;
	readonly className?: string;
}

export const Summary = ({ sectionTitle, summary, className }: SummaryProps) => (
	<Section className={className}>
		<h2
			className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground/60 print:break-after-avoid print:tracking-normal"
			id="about-section"
		>
			{sectionTitle}
		</h2>
		<div className="border-l border-border/70 pl-4 sm:pl-5 print:border-none print:pl-0">
			<div className="max-w-[74ch] text-pretty text-[0.96rem] leading-relaxed text-foreground/85 print:text-[12px]">
				{summary}
			</div>
		</div>
	</Section>
);
