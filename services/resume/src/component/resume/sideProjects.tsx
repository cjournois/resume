import { Badge } from '@cjournois/ui-components-ts';
import { OpenNewWindow } from 'iconoir-react';
import { ResumeCard } from '@/component/ui/resume-card';
import { Section } from '@/component/ui/section';
import { SectionTitle } from '@/component/ui/section-title';
import { splitLeadSentence, splitSentences } from '@/util/format/lead-sentence';
import type { ResumeData, ResumeUiStrings } from '@/util/types';

interface ProjectLinkProps {
	readonly linkOpensNewTab: string;
	readonly title: string;
	readonly url?: string | null;
}

const ProjectLink = ({ linkOpensNewTab, title, url }: ProjectLinkProps) => {
	if (!url) {
		return <span>{title}</span>;
	}

	return (
		<a
			aria-label={linkOpensNewTab.replaceAll('{title}', title)}
			className="inline-flex items-center hover:underline"
			href={url}
			rel="noopener noreferrer"
			target="_blank"
		>
			{title}
			<OpenNewWindow aria-hidden="true" className="ml-1 size-3" />
		</a>
	);
};

interface ProjectBadgeListProps {
	readonly ariaProjectTags: string;
	readonly badges: readonly string[];
	readonly className?: string;
}

const ProjectBadgeList = ({ ariaProjectTags, badges, className }: ProjectBadgeListProps) => {
	if (badges.length === 0) {
		return null;
	}

	return (
		<ul
			aria-label={ariaProjectTags}
			className={['inline-flex list-none flex-wrap gap-x-1 gap-y-1 p-0', className].filter(Boolean).join(' ')}
		>
			{badges.map((badge) => (
				<li key={badge}>
					<Badge className="align-middle text-[11px] print:px-1 print:py-0.5 print:text-[11px] print:leading-tight">
						{badge}
					</Badge>
				</li>
			))}
		</ul>
	);
};

interface ProjectPeriodProps {
	readonly start?: string;
	readonly end?: string | null;
	readonly present: string;
}

const ProjectPeriod = ({ start, end, present }: ProjectPeriodProps) => {
	if (!start) {
		return null;
	}

	return (
		<div
			className="shrink-0 whitespace-nowrap text-xs tabular-nums text-foreground/55 sm:ml-auto"
			title={`Project period: ${start} to ${end ?? present}`}
		>
			{start} – {end ?? present}
		</div>
	);
};

const ProjectDescription = ({ ariaLabel, text }: { readonly ariaLabel: string; readonly text: string }) => {
	const { lead, rest } = splitLeadSentence(text);
	const details = splitSentences(rest);
	return (
		<div aria-label={ariaLabel}>
			<p className="text-pretty text-sm leading-relaxed text-foreground/80 print:text-[10pt] print:leading-snug">
				{lead}
			</p>
			{details.length > 0 ? (
				<ul className="mt-2 list-outside list-disc space-y-1 pl-4 text-sm leading-relaxed text-foreground/80 print:hidden">
					{details.map((sentence) => (
						<li key={sentence}>{sentence}</li>
					))}
				</ul>
			) : null}
		</div>
	);
};

interface ProjectCardProps {
	readonly ariaProjectDescription: string;
	readonly ariaProjectTags: string;
	readonly badges?: readonly string[];
	readonly description: string;
	readonly end?: string | null;
	readonly linkOpensNewTab: string;
	readonly present: string;
	readonly showDetails?: boolean;
	readonly skillNames?: readonly string[];
	readonly start?: string;
	readonly title: string;
	readonly url?: string | null;
}

const ProjectCard = ({
	ariaProjectDescription,
	ariaProjectTags,
	badges = [],
	description,
	end,
	linkOpensNewTab,
	present,
	showDetails = false,
	skillNames = [],
	start,
	title,
	url,
}: ProjectCardProps) => (
	<ResumeCard className="flex h-full flex-col">
		<div className="flex flex-col space-y-1">
			<div className="space-y-1">
				<div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-x-2">
					<div className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-2 sm:gap-y-1">
						<h3 className="shrink-0 text-base font-semibold print:text-[14px]">
							<ProjectLink linkOpensNewTab={linkOpensNewTab} title={title} url={url} />
						</h3>
						<ProjectBadgeList ariaProjectTags={ariaProjectTags} badges={badges} />
					</div>
					<ProjectPeriod end={end} present={present} start={start} />
				</div>
				<ProjectDescription ariaLabel={ariaProjectDescription} text={description} />
				{showDetails && skillNames.length > 0 ? (
					<ul aria-label={ariaProjectTags} className="mt-2 flex list-none flex-wrap gap-1 p-0">
						{skillNames.map((name) => (
							<li key={`${title}-skill-${name}`}>
								<Badge className="align-middle text-[10px] print:text-[11px]">{name}</Badge>
							</li>
						))}
					</ul>
				) : null}
			</div>
		</div>
	</ResumeCard>
);

interface ProjectsProps {
	readonly sideProjects: ResumeData['sideProjects'];
	readonly showDetails?: boolean;
	readonly ui: ResumeUiStrings;
}

export const Projects = ({ sideProjects, showDetails = false, ui }: ProjectsProps) => (
	<Section className="scroll-mb-16 print:break-inside-avoid">
		<SectionTitle id="side-projects">{ui.sideProjects.sectionTitle}</SectionTitle>
		<div aria-labelledby="side-projects" className="grid grid-cols-1 gap-2" role="feed">
			{sideProjects
				.filter((sideProject) => !sideProject.hidden)
				.map((sideProject) => (
					<article key={sideProject.id} className="h-full print:break-inside-avoid">
						<ProjectCard
							ariaProjectDescription={ui.aria.projectDescription}
							ariaProjectTags={ui.aria.projectTags}
							badges={sideProject.badges}
							description={sideProject.description}
							end={sideProject.end}
							linkOpensNewTab={ui.sideProjects.linkOpensNewTab}
							present={ui.period.present}
							showDetails={showDetails}
							skillNames={sideProject.skills}
							start={sideProject.start}
							title={sideProject.title}
							url={sideProject.url}
						/>
					</article>
				))}
		</div>
	</Section>
);
