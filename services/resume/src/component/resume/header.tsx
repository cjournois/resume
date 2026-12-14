import { Avatar, Button } from '@cjournois/ui-components-ts';
import { Globe, Mail, MapPin, Phone } from 'iconoir-react';
import type React from 'react';
import { Fragment } from 'react';
import { ForgejoIcon } from '@/component/icons/forgejo-icon';
import { GitHubIcon } from '@/component/icons/github-icon';
import { LinkedInIcon } from '@/component/icons/linkedin-icon';
import { formatPhone } from '@/util/format/phone';
import type { IconType, ResumeData } from '@/util/types';

const ICON_MAP: Record<IconType, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
	github: GitHubIcon,
	linkedin: LinkedInIcon,
	forgejo: ForgejoIcon,
	globe: Globe,
	mail: Mail,
	phone: Phone,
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
			<MapPin aria-hidden="true" className="size-3" />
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
			aria-label={label}
			className="h-8 w-8 p-0"
			href={href}
			rel="noopener noreferrer"
			size="sm"
			target="_blank"
			variant="secondary"
		>
			{isImageIcon ? (
				<picture>
					<source srcSet={iconType} type="image/svg+xml" />
					<img alt="" aria-hidden="true" className="size-4" src={fallbackImagePath ?? iconType} />
				</picture>
			) : (
				<IconComponent aria-hidden="true" className="size-4" />
			)}
		</Button>
	);
};

interface ContactButtonsProps {
	readonly contact: ResumeData['contact'];
	readonly contactLinksAria: string;
	readonly labels: {
		readonly email: string;
		readonly phone: string;
	};
}

const ContactButtons = ({ contact, contactLinksAria, labels }: ContactButtonsProps) => (
	<ul
		aria-label={contactLinksAria}
		className="flex list-none flex-wrap gap-2 pt-1 text-sm text-foreground/80 print:hidden"
	>
		{contact.email ? (
			<li>
				<SocialButton href={`mailto:${contact.email}`} iconType="mail" label={labels.email} />
			</li>
		) : null}
		{contact.tel ? (
			<li>
				<SocialButton href={`tel:${contact.tel}`} iconType="phone" label={labels.phone} />
			</li>
		) : null}
		{contact.social.map((social) => (
			<li key={social.name}>
				<SocialButton href={social.url} iconType={social.icon} label={social.name} />
			</li>
		))}
	</ul>
);

interface PrintContactProps {
	readonly contact: ResumeData['contact'];
	readonly personalWebsiteUrl?: string;
	readonly showPath: boolean;
}

function websiteDisplay(url: string, withPath: boolean): string {
	try {
		const { hostname, pathname } = new URL(url);
		const host = hostname.replace(/^www\./, '');
		return withPath ? `${host}${pathname}` : host;
	} catch {
		return url;
	}
}

const PRINTED_SOCIAL_ICONS: ReadonlySet<string> = new Set(['linkedin', 'github', 'forgejo']);

interface PrintLink {
	readonly href: string;
	readonly text: string;
}

const PrintLinkLine = ({ links }: { links: readonly PrintLink[] }) =>
	links.length > 0 ? (
		<div className="flex flex-wrap gap-x-2">
			{links.map(({ href, text }, index) => (
				<Fragment key={href}>
					{index > 0 ? <span aria-hidden="true">|</span> : null}
					<a className="underline hover:text-foreground/70" href={href}>
						{text}
					</a>
				</Fragment>
			))}
		</div>
	) : null;

const PrintContact = ({ contact, personalWebsiteUrl, showPath }: PrintContactProps) => {
	const reach = [
		...(personalWebsiteUrl ? [{ href: personalWebsiteUrl, text: websiteDisplay(personalWebsiteUrl, showPath) }] : []),
		...(contact.email ? [{ href: `mailto:${contact.email}`, text: contact.email }] : []),
		...(contact.tel ? [{ href: `tel:${contact.tel}`, text: formatPhone(contact.tel) }] : []),
	];
	const profiles = contact.social
		.filter((social) => PRINTED_SOCIAL_ICONS.has(social.icon))
		.map((social) => ({ href: social.url, text: websiteDisplay(social.url, true) }));

	return (
		<div className="hidden flex-col gap-y-0.5 text-sm text-foreground/80 print:flex print:text-[12px]">
			<PrintLinkLine links={reach} />
			<PrintLinkLine links={profiles} />
		</div>
	);
};

export const Header = ({ resumeData }: { resumeData: ResumeData }) => {
	const { ui } = resumeData;
	return (
		<header className="grid grid-cols-[1fr_auto] items-start gap-4 sm:gap-6">
			<div className="flex flex-col gap-3">
				<h1
					className="text-3xl leading-9 font-semibold tracking-tight sm:text-[2rem] print:tracking-normal print:text-(--resume-print-name) lg:text-[2.2rem]"
					id="resume-name"
				>
					{resumeData.name}
				</h1>
				<p className="max-w-[72ch] text-pretty text-base leading-relaxed text-foreground/82 print:text-[11pt] print:font-medium print:text-foreground">
					{resumeData.about}
				</p>
				<LocationLink location={resumeData.location} locationLink={resumeData.locationLink} />
				<ContactButtons contact={resumeData.contact} contactLinksAria={ui.aria.contactLinks} labels={ui.header} />
				<PrintContact
					contact={resumeData.contact}
					personalWebsiteUrl={resumeData.personalWebsiteUrl}
					showPath={Boolean(resumeData.view)}
				/>
				{resumeData.contact.tel && resumeData.contact.telNote ? (
					<p className="text-sm text-foreground/70 print:hidden">{resumeData.contact.telNote}</p>
				) : null}
			</div>
			<Avatar
				className={`size-20 justify-self-end rounded-lg border border-border shadow-xs sm:size-28${ui.page.printAvatar ? '' : ' print:hidden'}`}
				name={resumeData.name}
				src={resumeData.avatarUrl}
			/>
		</header>
	);
};
