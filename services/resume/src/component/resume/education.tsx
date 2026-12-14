import { ResumeCard } from '@/component/ui/resume-card';
import { Section } from '@/component/ui/section';
import type { ResumeData } from '@/util/types';

type EducationItem = ResumeData['education'][number];

function educationEntryDomId(item: EducationItem): string {
	const slug = [item.school, item.start, item.end]
		.join('-')
		.toLowerCase()
		.replace(/\s+/g, '-')
		.replace(/[^a-z0-9-]/g, '');
	return `education-${slug}`;
}

interface EducationPeriodProps {
	readonly start: EducationItem['start'];
	readonly end: EducationItem['end'];
}

const EducationPeriod = ({ start, end }: EducationPeriodProps) => {
	return (
		<div className="shrink-0 text-xs tabular-nums text-foreground/55" title={`Period: ${start} to ${end}`}>
			{start} - {end}
		</div>
	);
};

interface EducationItemProps {
	readonly education: EducationItem;
}

const EducationItemCard = ({ education }: EducationItemProps) => {
	const { school, start, end, degree } = education;
	const entryId = educationEntryDomId(education);

	return (
		<ResumeCard>
			<div className="flex items-start justify-between gap-x-2 print:items-baseline">
				<div className="print:text-[12px]">
					<h3 className="text-base font-semibold leading-none print:inline print:text-[13px]" id={entryId}>
						{school}
					</h3>
					<p
						aria-labelledby={entryId}
						className="mt-2 text-sm leading-relaxed text-foreground/80 print:mt-0 print:inline print:text-[12px] print:before:content-['_—_']"
					>
						{degree}
					</p>
				</div>
				<EducationPeriod end={end} start={start} />
			</div>
		</ResumeCard>
	);
};

interface EducationListProps {
	readonly education: readonly EducationItem[];
	readonly sectionTitle: string;
}

export const Education = ({ education, sectionTitle }: EducationListProps) => {
	return (
		<Section>
			<h2
				className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground/60 print:break-after-avoid print:tracking-normal"
				id="education-section"
			>
				{sectionTitle}
			</h2>
			<div aria-labelledby="education-section" className="space-y-3 print:space-y-1" role="feed">
				{education.map((item) => (
					<article key={educationEntryDomId(item)} className="print:break-inside-avoid">
						<EducationItemCard education={item} />
					</article>
				))}
			</div>
		</Section>
	);
};
