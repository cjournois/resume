import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/component/ui/card';
import { Badge } from '@/component/ui/badge';
import { Section } from '@/component/ui/section';
import { ExternalLink } from 'lucide-react';
import type { ResumeData, ResumeUiStrings } from '@/util/types';
import { cn } from '@/util/utils';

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
		<>
			<a
				aria-label={linkOpensNewTab.replaceAll('{title}', title)}
				className="inline-flex items-center hover:underline"
				href={url}
				rel="noopener noreferrer"
				target="_blank"
			>
				{title}
				<ExternalLink
					aria-hidden="true"
					className="ml-1 size-3"
				/>
			</a>
			<div
				aria-hidden="true"
				className="hidden font-mono text-xs underline print:visible"
			>
				{url.replace('https://', '').replace('www.', '').replace('/', '')}
			</div>
		</>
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
			className={cn('inline-flex list-none flex-wrap gap-x-1 gap-y-1 p-0', className)}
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

interface ProjectCardProps {
	readonly ariaProjectDescription: string;
	readonly ariaProjectTags: string;
	readonly badges?: readonly string[];
	readonly description: string;
	readonly linkOpensNewTab: string;
	readonly showDetails?: boolean;
	readonly skillNames?: readonly string[];
	readonly title: string;
	readonly url?: string | null;
}

const ProjectCard = ({
	ariaProjectDescription,
	ariaProjectTags,
	badges = [],
	description,
	linkOpensNewTab,
	showDetails = false,
	skillNames = [],
	title,
	url,
}: ProjectCardProps) => (
	<Card className="flex h-full flex-col p-3">
		<CardHeader>
			<div className="space-y-1">
				<div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-2 sm:gap-y-1">
					<CardTitle className="shrink-0 text-base font-semibold">
						<ProjectLink
							linkOpensNewTab={linkOpensNewTab}
							title={title}
							url={url}
						/>
					</CardTitle>
					<ProjectBadgeList
						ariaProjectTags={ariaProjectTags}
						badges={badges}
					/>
				</div>
				<CardDescription
					aria-label={ariaProjectDescription}
					className="text-pretty text-sm leading-relaxed text-foreground/80 print:text-[10px]"
				>
					{description}
				</CardDescription>
				{showDetails && skillNames.length > 0 ? (
					<ul
						aria-label={ariaProjectTags}
						className="mt-2 flex list-none flex-wrap gap-1 p-0"
					>
						{skillNames.map((name) => (
							<li key={`${title}-skill-${name}`}>
								<Badge
									className="align-middle text-[10px] print:text-[9px]"
									variant="outline"
								>
									{name}
								</Badge>
							</li>
						))}
					</ul>
				) : null}
			</div>
		</CardHeader>
	</Card>
);

interface ProjectsProps {
	readonly sideProjects: ResumeData['sideProjects'];
	readonly showDetails?: boolean;
	readonly ui: ResumeUiStrings;
}

export const Projects = ({ sideProjects, showDetails = false, ui }: ProjectsProps) => (
	<Section className="scroll-mb-16 print:space-y-4">
		<h2
			className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground/60 print:break-after-avoid"
			id="side-projects"
		>
			{ui.sideProjects.sectionTitle}
		</h2>
		<div
			aria-labelledby="side-projects"
			className="grid grid-cols-1 gap-2 md:grid-cols-2 print:grid-cols-2 print:gap-2"
			role="feed"
		>
			{sideProjects.filter((sideProject) => !sideProject.hidden).map((sideProject) => (
				<article
					key={sideProject.title}
					className="h-full print:break-inside-avoid"
				>
					<ProjectCard
						ariaProjectDescription={ui.aria.projectDescription}
						ariaProjectTags={ui.aria.projectTags}
						badges={sideProject.badges}
						description={sideProject.description}
						linkOpensNewTab={ui.sideProjects.linkOpensNewTab}
						showDetails={showDetails}
						skillNames={sideProject.skills}
						title={sideProject.title}
						url={sideProject.url}
					/>
				</article>
			))}
		</div>
	</Section>
);
