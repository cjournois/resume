import { GlobeIcon, MailIcon, MapPinIcon, PhoneIcon } from 'lucide-react';
import type React from 'react';
import { Avatar } from '@/component/avatar';
import { ForgejoIcon } from '@/component/icons/forgejo-icon';
import { GitHubIcon } from '@/component/icons/github-icon';
import { LinkedInIcon } from '@/component/icons/linkedin-icon';
import { Button } from '@/component/ui/button';
import type { IconType, ResumeData } from '@/util/types';

const ICON_MAP: Record<IconType, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
	github: GitHubIcon,
	linkedin: LinkedInIcon,
	forgejo: ForgejoIcon,
	globe: GlobeIcon,
	mail: MailIcon,
	phone: PhoneIcon,
} as const;

function isIconType(value: string): value is IconType {
	return value in ICON_MAP;
}

interface LocationLinkProps {
  readonly location: ResumeData['location'];
  readonly locationLink: ResumeData['locationLink'];
}

const LocationLink = ({ location, locationLink }: LocationLinkProps) => (
	<p className="max-w-md items-center text-pretty text-sm text-foreground/75">
		<a
			aria-label={`Location: ${location}`}
			className="inline-flex items-center gap-x-1.5 align-baseline leading-none transition-colors hover:text-foreground hover:underline"
			href={locationLink}
			rel="noopener noreferrer"
			target="_blank"
		>
			<MapPinIcon
				aria-hidden="true"
				className="size-3"
			/>
			{location}
		</a>
	</p>
);

interface SocialButtonProps {
  readonly href: string;
  readonly iconType: string;
  readonly label: string;
}

function getImageFallbackPath(iconPath: string): string | null {
	if (!iconPath.endsWith('.svg')) {
		return null;
	}

	return iconPath.replace(/\.svg$/i, '.png');
}

const SocialButton = ({ href, iconType, label }: SocialButtonProps) => {
	const IconComponent = isIconType(iconType) ? ICON_MAP[iconType] : null;
	const isImageIcon = !IconComponent;
	const fallbackImagePath = isImageIcon ? getImageFallbackPath(iconType) : null;

	return (
		<Button
			asChild
			className="h-8 w-8 border-border bg-background text-foreground/70 shadow-sm transition-all hover:-translate-y-0.5 hover:text-foreground"
			size="icon"
			variant="outline"
		>
			<a
				aria-label={label}
				href={href}
				rel="noopener noreferrer"
				target="_blank"
			>
				{isImageIcon ? (
					<picture>
						<source
							srcSet={iconType}
							type="image/svg+xml"
						/>
						<img
							alt=""
							aria-hidden="true"
							className="size-4"
							src={fallbackImagePath ?? iconType}
						/>
					</picture>
				) : (
					<IconComponent
						aria-hidden="true"
						className="size-4"
					/>
				)}
			</a>
		</Button>
	);
};

interface ContactButtonsProps {
	readonly contact: ResumeData['contact'];
	readonly contactLinksAria: string;
	readonly labels: {
		readonly email: string;
		readonly personalWebsite: string;
		readonly phone: string;
	};
	readonly personalWebsiteUrl?: string;
}

const ContactButtons = ({
	contact,
	contactLinksAria,
	labels,
	personalWebsiteUrl,
}: ContactButtonsProps) => (
	<ul
		aria-label={contactLinksAria}
		className="flex list-none flex-wrap gap-2 pt-1 text-sm text-foreground/80 print:hidden"
	>
		{personalWebsiteUrl ? (
			<li>
				<SocialButton
					href={personalWebsiteUrl}
					iconType="globe"
					label={labels.personalWebsite}
				/>
			</li>
		) : null}
		{contact.email ? (
			<li>
				<SocialButton
					href={`mailto:${contact.email}`}
					iconType="mail"
					label={labels.email}
				/>
			</li>
		) : null}
		{contact.tel ? (
			<li>
				<SocialButton
					href={`tel:${contact.tel}`}
					iconType="phone"
					label={labels.phone}
				/>
			</li>
		) : null}
		{contact.social.map((social) => (
			<li key={social.name}>
				<SocialButton
					href={social.url}
					iconType={social.icon}
					label={social.name}
				/>
			</li>
		))}
	</ul>
);

interface PrintContactProps {
  readonly contact: ResumeData['contact'];
  readonly personalWebsiteUrl?: string;
}

function getSafeHostname(url?: string): string | null {
	if (!url) {
		return null;
	}

	try {
		return new URL(url).hostname;
	} catch {
		return url;
	}
}

const PrintContact = ({ contact, personalWebsiteUrl }: PrintContactProps) => (
	<div className="hidden gap-x-2 text-sm text-foreground/80 print:flex print:text-[12px]">
		{personalWebsiteUrl ? (
			<>
				<a
					className="underline hover:text-foreground/70"
					href={personalWebsiteUrl}
				>
					{getSafeHostname(personalWebsiteUrl)}
				</a>
				<span aria-hidden="true">/</span>
			</>
		) : null}
		{contact.email ? (
			<>
				<a
					className="underline hover:text-foreground/70"
					href={`mailto:${contact.email}`}
				>
					{contact.email}
				</a>
				<span aria-hidden="true">/</span>
			</>
		) : null}
		{contact.tel ? (
			<a
				className="underline hover:text-foreground/70"
				href={`tel:${contact.tel}`}
			>
				{contact.tel}
			</a>
		) : null}
	</div>
);

export const Header = ({ resumeData }: { resumeData: ResumeData }) => {
	const { ui } = resumeData;
	return (
		<header className="grid grid-cols-[1fr_auto] items-start gap-4 sm:gap-6">
			<div className="space-y-3">
				<h1
					className="text-3xl font-semibold tracking-tight sm:text-[2rem] lg:text-[2.2rem]"
					id="resume-name"
				>
					{resumeData.name}
				</h1>
				<p className="max-w-[72ch] text-pretty text-base leading-relaxed text-foreground/82 print:text-[12px]">
					{resumeData.about}
				</p>
				<LocationLink
					location={resumeData.location}
					locationLink={resumeData.locationLink}
				/>
				<ContactButtons
					contact={resumeData.contact}
					contactLinksAria={ui.aria.contactLinks}
					labels={ui.header}
					personalWebsiteUrl={resumeData.personalWebsiteUrl}
				/>
				<PrintContact
					contact={resumeData.contact}
					personalWebsiteUrl={resumeData.personalWebsiteUrl}
				/>
			</div>
			<Avatar
				alt={ui.header.avatarAlt.replaceAll('{name}', resumeData.name)}
				className="size-20 justify-self-end rounded-lg border border-border shadow-sm sm:size-28"
				fallback={resumeData.initials}
				src={resumeData.avatarUrl}
			/>
		</header>
	);
};
