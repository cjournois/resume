import { Badge } from '@/component/ui/badge';
import { Card, CardContent, CardHeader } from '@/component/ui/card';
import { Section } from '@/component/ui/section';
import { ExternalLink } from 'lucide-react';
import type { ResumeData, ResumeUiWorkStrings } from '@/util/types';
import { cn } from '@/util/utils';

type WorkExperienceItem = ResumeData['work'][number];
type WorkBadges = readonly string[];

interface BadgeListProps {
	readonly ariaLabel: string;
	readonly className?: string;
	readonly badges: WorkBadges;
}

const BadgeList = ({ ariaLabel, className, badges }: BadgeListProps) => {
	if (badges.length === 0) {
		return null;
	}

	return (
		<ul
			aria-label={ariaLabel}
			className={cn('inline-flex list-none gap-x-1 p-0', className)}
		>
			{badges.map((badge) => (
				<li key={badge}>
					<Badge
						className="align-middle text-[11px] print:px-1 print:py-0.5 print:text-[8px] print:leading-tight"
						variant="secondary"
					>
						{badge}
					</Badge>
				</li>
			))}
		</ul>
	);
};

interface WorkPeriodProps {
  readonly start: WorkExperienceItem['start'];
  readonly end?: WorkExperienceItem['end'];
}

const WorkPeriod = ({ start, end }: WorkPeriodProps) => (
	<div
		className="text-xs tabular-nums text-foreground/55"
		title={`Employment period: ${start} to ${end ?? 'Present'}`}
	>
		{start} - {end ?? 'Present'}
	</div>
);

interface CompanyLinkProps {
	readonly company: WorkExperienceItem['company'];
	readonly url: WorkExperienceItem['url'];
	readonly websiteAriaTemplate: string;
}

const CompanyLink = ({ company, url, websiteAriaTemplate }: CompanyLinkProps) => (
	<a
		aria-label={websiteAriaTemplate.replaceAll('{company}', company)}
		className="inline-flex items-center hover:underline"
		href={url}
		rel="noopener noreferrer"
		target="_blank"
	>
		{company}
		<ExternalLink
			aria-hidden="true"
			className="ml-1 size-3"
		/>
	</a>
);

interface WorkExperienceCardProps {
	readonly ariaTechnologies: string;
	readonly showDetails?: boolean;
	readonly uiWork: ResumeUiWorkStrings;
	readonly work: WorkExperienceItem;
}

const WorkExperienceCard = ({
	ariaTechnologies,
	showDetails = false,
	uiWork,
	work,
}: WorkExperienceCardProps) => {
	const { company, url, badges, title, logo, start, end, summary, achievements, skills } = work;
	const logoFallback = logo?.endsWith('.svg') ? logo.replace(/\.svg$/i, '.png') : logo;

	return (
		<Card className="p-3 print:border-none print:bg-transparent print:p-0 print:py-0">
			<CardHeader className="print:space-y-1">
				<div className="flex items-center justify-between gap-x-2 text-[15px]">
					<h3 className="inline-flex items-center justify-center gap-x-1.5 font-semibold leading-none print:text-sm">
						{logo ? (
							<picture>
								<source
									srcSet={logo}
									type="image/svg+xml"
								/>
								<img
									alt=""
									aria-hidden="true"
									className="size-4 rounded-sm object-contain"
									src={logoFallback}
								/>
							</picture>
						) : null}
						<CompanyLink
							company={company}
							url={url}
							websiteAriaTemplate={uiWork.companyWebsiteAria}
						/>
						<BadgeList
							ariaLabel={ariaTechnologies}
							badges={badges}
							className="hidden gap-x-1 sm:inline-flex"
						/>
					</h3>
					<WorkPeriod
						end={end}
						start={start}
					/>
				</div>
				<h4 className="text-sm font-medium leading-none text-foreground/75 print:text-[12px]">
					{title}
				</h4>
			</CardHeader>
			<CardContent>
				<div className="mt-2 text-pretty text-sm leading-relaxed text-foreground/80 print:mt-1 print:text-[10px]">
					<p>{summary}</p>
					{achievements.length > 0 ? (
						<ul className="mt-2 list-inside list-disc space-y-1">
							{achievements.map((highlight) => (
								<li key={highlight}>{highlight}</li>
							))}
						</ul>
					) : null}
				</div>
				<div className="mt-2">
					<BadgeList
						ariaLabel={ariaTechnologies}
						badges={badges}
						className="flex-wrap gap-1 sm:hidden"
					/>
				</div>
				{showDetails && skills && skills.length > 0 ? (
					<ul
						aria-label={ariaTechnologies}
						className="mt-3 flex list-none flex-wrap gap-1 p-0"
					>
						{skills.map((name) => (
							<li key={`${company}-${title}-skill-${name}`}>
								<Badge
									className="text-[10px] print:text-[9px]"
									variant="outline"
								>
									{name}
								</Badge>
							</li>
						))}
					</ul>
				) : null}
			</CardContent>
		</Card>
	);
};

interface WorkExperienceProps {
	readonly ariaTechnologies: string;
	readonly showDetails?: boolean;
	readonly uiWork: ResumeUiWorkStrings;
	readonly work: ResumeData['work'];
}

export const WorkExperience = ({
	ariaTechnologies,
	showDetails = false,
	uiWork,
	work,
}: WorkExperienceProps) => (
	<Section>
		<h2
			className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground/60 print:break-after-avoid"
			id="work-experience"
		>
			{uiWork.sectionTitle}
		</h2>
		<div
			aria-labelledby="work-experience"
			className="space-y-3 print:space-y-0"
			role="feed"
		>
			{work.map((item) => (
				<article
					key={`${item.company}-${item.start}`}
					className="print:break-inside-avoid"
				>
					<WorkExperienceCard
						ariaTechnologies={ariaTechnologies}
						showDetails={showDetails}
						uiWork={uiWork}
						work={item}
					/>
				</article>
			))}
		</div>
	</Section>
);
