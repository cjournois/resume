import { Section } from '@/component/ui/section';
import { SectionTitle } from '@/component/ui/section-title';

interface SummaryProps {
	readonly sectionTitle: string;
	readonly summary: string;
	readonly className?: string;
}

export const Summary = ({ sectionTitle, summary, className }: SummaryProps) => (
	<Section className={className}>
		<SectionTitle id="about-section">{sectionTitle}</SectionTitle>
		<div className="border-l border-border/70 pl-4 sm:pl-5 print:border-none print:pl-0">
			<div className="max-w-[74ch] text-pretty text-[0.96rem] leading-relaxed text-foreground/85 print:max-w-none print:text-[10pt] print:leading-[1.4]">
				{summary}
			</div>
		</div>
	</Section>
);
