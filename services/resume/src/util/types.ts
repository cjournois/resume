export type IconType = 'github' | 'linkedin' | 'forgejo' | 'globe' | 'mail' | 'phone';

export interface ResumeUiPageStrings {
	readonly loadError: string;
	readonly loading: string;
	readonly printTitle: string;
}

export interface ResumeUiAriaStrings {
	readonly resumeContent: string;
	readonly quickNav: string;
	readonly contactLinks: string;
	readonly closeDialog: string;
	readonly projectTags: string;
	readonly projectDescription: string;
	readonly skillsBySection: string;
	readonly workTechnologies: string;
}

export interface ResumeUiHeaderStrings {
	readonly personalWebsite: string;
	readonly email: string;
	readonly phone: string;
	readonly avatarAlt: string;
}

export interface ResumeUiCommandStrings {
	readonly kbdPress: string;
	readonly kbdToOpen: string;
	readonly openMenuAria: string;
	readonly searchPlaceholder: string;
	readonly empty: string;
	readonly groupActions: string;
	readonly groupLinks: string;
	readonly groupSettings: string;
	readonly print: string;
	readonly theme: string;
	readonly themeLight: string;
	readonly themeDark: string;
	readonly language: string;
	readonly profile: string;
	readonly profileFull: string;
	readonly personalWebsite: string;
	readonly skillsShowDetails: string;
	readonly skillsHideDetails: string;
}

export interface ResumeUiCommandKeywords {
	readonly print: string[];
	readonly theme: string[];
	readonly language: string[];
	readonly profile: string[];
}

export interface ResumeUiProjectsStrings {
	readonly sectionTitle: string;
	readonly linkOpensNewTab: string;
}

export interface ResumeUiSummaryStrings {
	readonly sectionTitle: string;
}

export interface ResumeUiPeriodStrings {
	readonly present: string;
}

export interface ResumeUiSkillsStrings {
	readonly sectionTitle: string;
}

export interface ResumeUiEducationStrings {
	readonly sectionTitle: string;
}

export interface ResumeUiLanguagesStrings {
	readonly sectionTitle: string;
}

export interface ResumeUiWorkStrings {
	readonly sectionTitle: string;
	readonly companyWebsiteAria: string;
}

export interface ResumeUiStrings {
	readonly page: ResumeUiPageStrings;
	readonly aria: ResumeUiAriaStrings;
	readonly header: ResumeUiHeaderStrings;
	readonly summary: ResumeUiSummaryStrings;
	readonly period: ResumeUiPeriodStrings;
	readonly skills: ResumeUiSkillsStrings;
	readonly education: ResumeUiEducationStrings;
	readonly languages: ResumeUiLanguagesStrings;
	readonly work: ResumeUiWorkStrings;
	readonly sideProjects: ResumeUiProjectsStrings;
	readonly command: ResumeUiCommandStrings;
	readonly commandKeywords: ResumeUiCommandKeywords;
}

export interface LinkedInPage {
	page: string;
	name: string;
}

export interface ResumeLinkedIn {
	skills: string[];
	topSkills: string[];
	follow?: LinkedInPage[];
}

export interface ResumeData {
	name: string;
	initials: string;
	location: string;
	locationLink: string;
	about: string;
	summary: string;
	avatarUrl: string;
	personalWebsiteUrl: string;
	contact: {
		email: string;
		tel: string;
		telNote?: string;
		social: {
			name: string;
			url: string;
			icon: string;
		}[];
	};
	education: {
		school: string;
		degree: string;
		start: string;
		end: string;
		hidden?: boolean;
		linkedin?: LinkedInPage;
	}[];
	work: {
		id: string;
		company: string;
		url: string;
		badges: string[];
		title: string;
		logo?: string;
		start: string;
		end: string | null;
		summary: string;
		achievements: string[];
		skills?: string[];
		printHidden?: boolean;
		hidden?: boolean;
		linkedin?: LinkedInPage;
	}[];
	skills: {
		section: string;
		items: {
			name: string;
			stats?: {
				count: number;
				latestYear: number;
				score: number;
			};
		}[];
	}[];
	languages?: {
		language: string;
		level: string;
		cefr?: string;
	}[];
	sideProjects: {
		id: string;
		title: string;
		skills: string[];
		description: string;
		badges?: string[];
		start?: string;
		end?: string | null;
		url?: string | null;
		hidden?: boolean;
		linkedin?: {
			image?: string;
		};
	}[];
	linkedin?: ResumeLinkedIn;
	masterdata?: ResumeMasterData;
	view?: ResumeViewOption;
	ui: ResumeUiStrings;
}

export interface ResumeViewOption {
	readonly id: string;
	readonly label: string;
}

export interface ResumeView {
	readonly label: string;
	readonly about: string;
	readonly summary: string;
	readonly workOrder?: readonly string[];
	readonly hide?: readonly string[];
	readonly skillSectionsFirst?: readonly string[];
}

export interface SkillsCategoryMap {
	section: string;
	skills: string[];
}

export interface ResumeMasterData {
	default: {
		locale: 'en' | 'fr';
		theme: 'light' | 'dark' | 'system';
		showSkillsDetails: boolean;
	};
	options: {
		skills: {
			minScore: number;
			maxItemsPerCategory: number;
		};
	};
}
