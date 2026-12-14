import { Badge } from '@cjournois/ui-components-ts';
import { Section } from '@/component/ui/section';
import type { ResumeData } from '@/util/types';

type SkillsList = ResumeData['skills'];

interface SkillsListProps {
	readonly skills: SkillsList;
	readonly className?: string;
	readonly showDetails?: boolean;
}

interface SkillsGridProps extends SkillsListProps {
	readonly ariaSkillsBySection: string;
}

const SkillsGrid = ({ ariaSkillsBySection, skills, className, showDetails = false }: SkillsGridProps) => (
	<div
		aria-label={ariaSkillsBySection}
		className={['grid grid-cols-1 gap-2 md:grid-cols-2 print:grid-cols-1 print:gap-0.5', className]
			.filter(Boolean)
			.join(' ')}
	>
		{skills.map((skillSection) => (
			<article
				key={skillSection.section}
				className="p-2 print:break-inside-avoid print:p-0 print:text-[12px] print:leading-snug"
			>
				<h3 className="mb-2 text-sm font-semibold tracking-tight text-foreground/90 print:mr-1 print:tracking-normal print:mb-0 print:inline print:text-[12px] print:after:content-[':']">
					{skillSection.section}
				</h3>
				<ul className="flex list-none flex-wrap gap-1.5 p-0 print:inline">
					{skillSection.items.map((skillItem) => (
						<li
							className="print:inline print:after:content-[',_'] print:last:after:content-none"
							key={`${skillSection.section}-${skillItem.name}`}
						>
							<Badge
								aria-label={skillItem.name}
								className="text-[10px] print:border-0 print:bg-transparent print:p-0 print:text-[12px] print:font-normal print:text-foreground/80"
							>
								{showDetails && typeof skillItem.stats?.score === 'number'
									? `${skillItem.name} (${String(skillItem.stats.score)})`
									: skillItem.name}
							</Badge>
						</li>
					))}
				</ul>
			</article>
		))}
	</div>
);

interface SkillsProps {
	readonly ariaSkillsBySection: string;
	readonly skills: SkillsList;
	readonly className?: string;
	readonly sectionTitle: string;
	readonly showDetails?: boolean;
}

export const Skills = ({ ariaSkillsBySection, skills, className, sectionTitle, showDetails = false }: SkillsProps) => (
	<Section className={className}>
		<h2
			className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground/60 print:break-after-avoid print:tracking-normal"
			id="skills-section"
		>
			{sectionTitle}
		</h2>
		<SkillsGrid
			ariaSkillsBySection={ariaSkillsBySection}
			className={className}
			showDetails={showDetails}
			skills={skills}
		/>
	</Section>
);
