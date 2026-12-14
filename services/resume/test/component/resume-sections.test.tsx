import { describe, expect, it } from 'bun:test';
import { Education } from '@/component/resume/education';
import { Header } from '@/component/resume/header';
import { Languages } from '@/component/resume/languages';
import { Projects } from '@/component/resume/sideProjects';
import { Skills } from '@/component/resume/skills';
import { WorkExperience } from '@/component/resume/work-experience';
import type { ResumeData, ResumeUiStrings } from '@/util/types';
import { mockResumeUi } from '../mock-resume-ui';
import { render } from '../testing-library';

const ui: ResumeUiStrings = mockResumeUi;

const baseResumeData: ResumeData = {
	name: 'Jane Doe',
	initials: 'JD',
	location: 'Paris, France',
	locationLink: 'https://maps.example.com/paris',
	about: 'Software Engineer',
	summary: 'Experienced engineer.',
	avatarUrl: 'https://example.com/avatar.jpg',
	personalWebsiteUrl: 'https://jane.dev',
	contact: {
		email: 'jane@example.com',
		tel: '+33612345678',
		social: [
			{ name: 'GitHub', url: 'https://github.com/jane', icon: 'github' },
			{ name: 'LinkedIn', url: 'https://linkedin.com/in/jane', icon: 'linkedin' },
		],
	},
	education: [{ school: 'MIT', degree: 'BSc Computer Science', start: '2015', end: '2019' }],
	work: [
		{
			id: 'acme-corp',
			company: 'Acme Corp',
			url: 'https://acme.com',
			badges: ['Remote', 'Full-time'],
			title: 'Senior Engineer',
			logo: '/assets/acme.svg',
			start: 'Jan 2020',
			end: null,
			summary: 'Led platform team.',
			achievements: ['Reduced latency by 40%', 'Mentored 3 juniors'],
			skills: ['TypeScript', 'React'],
		},
	],
	skills: [
		{
			section: 'Languages',
			items: [{ name: 'TypeScript', stats: { count: 10, latestYear: 2024, score: 95 } }, { name: 'Python' }],
		},
	],
	sideProjects: [
		{
			id: 'openlib',
			title: 'OpenLib',
			description: 'An open-source library.',
			badges: ['OSS'],
			skills: ['Rust'],
			url: 'https://openlib.dev',
			start: '2024',
		},
		{
			id: 'hiddenproject',
			title: 'HiddenProject',
			description: 'Should not appear.',
			badges: [],
			skills: [],
			hidden: true,
		},
	],
	ui,
};

describe('Header', () => {
	it('should render name, about, location, and avatar fallback', () => {
		const { container, getByRole } = render(<Header resumeData={baseResumeData} />);
		expect(getByRole('heading', { name: 'Jane Doe' })).not.toBeNull();
		expect(container.textContent).toContain('Software Engineer');
		expect(container.textContent).toContain('Paris, France');
	});

	it.each([
		['social buttons', 'https://github.com/jane'],
		['social buttons', 'https://linkedin.com/in/jane'],
		['email contact', 'mailto:jane@example.com'],
		['phone contact', 'tel:+33612345678'],
	])('should render %s link (%s)', (_label, href) => {
		const { container } = render(<Header resumeData={baseResumeData} />);
		expect(container.querySelector(`a[href="${href}"]`)).not.toBeNull();
	});

	it('should render avatar initials while the image is unloaded', () => {
		const { container } = render(<Header resumeData={baseResumeData} />);
		expect(container.querySelector('.cj-avatar__fallback')?.textContent).toBe('JD');
	});

	it('should link the personal website only in the printed contact line', () => {
		const { container, getByRole } = render(<Header resumeData={baseResumeData} />);
		const screenLinks = getByRole('list', { name: ui.aria.contactLinks });
		expect(screenLinks.querySelector('a[href="https://jane.dev"]')).toBeNull();
		expect(container.querySelector('a[href="https://jane.dev"]')?.textContent).toBe('jane.dev');
	});

	it('should print the forge address when a Forgejo profile is listed', () => {
		const data: ResumeData = {
			...baseResumeData,
			contact: {
				...baseResumeData.contact,
				social: [{ name: 'Forgejo (self-hosted)', url: 'https://git.example.com/jane', icon: 'forgejo' }],
			},
		};
		const { container } = render(<Header resumeData={data} />);
		const printed = container.querySelector('a[href="https://git.example.com/jane"]:not([aria-label])');
		expect(printed?.textContent).toBe('git.example.com/jane');
	});

	it('should print the LinkedIn address without www and the phone in groups', () => {
		const data: ResumeData = {
			...baseResumeData,
			contact: {
				...baseResumeData.contact,
				tel: '+33768212580',
				social: [{ name: 'LinkedIn', url: 'https://www.linkedin.com/in/jane', icon: 'linkedin' }],
			},
		};
		const { container } = render(<Header resumeData={data} />);
		const linkedin = container.querySelector('a[href="https://www.linkedin.com/in/jane"]:not([aria-label])');
		const phone = container.querySelector('a[href="tel:+33768212580"]:not([aria-label])');
		expect(linkedin?.textContent).toBe('linkedin.com/in/jane');
		expect(phone?.textContent).toBe('+33 7 68 21 25 80');
	});

	it.each([
		[false, true],
		[true, false],
	])('should hide the photo from print when printAvatar is %p: %p', (printAvatar, hiddenInPrint) => {
		const data: ResumeData = { ...baseResumeData, ui: { ...ui, page: { ...ui.page, printAvatar } } };
		const { container } = render(<Header resumeData={data} />);
		const avatar = container.querySelector('header > :last-child');
		expect(avatar?.classList.contains('print:hidden')).toBe(hiddenInPrint);
	});

	it('should render social button with custom image icon when icon is a path', () => {
		const data: ResumeData = {
			...baseResumeData,
			contact: {
				...baseResumeData.contact,
				social: [{ name: 'Custom', url: 'https://custom.dev', icon: '/icons/custom.svg' }],
			},
		};
		const { container } = render(<Header resumeData={data} />);
		const img = container.querySelector('picture img');
		expect(img).not.toBeNull();
		expect(img?.getAttribute('src')).toBe('/icons/custom.png');
	});

	it('should render the phone note when a phone number is set', () => {
		const data: ResumeData = {
			...baseResumeData,
			contact: { ...baseResumeData.contact, telNote: 'Leave a voicemail.' },
		};
		const { container } = render(<Header resumeData={data} />);
		expect(container.textContent).toContain('Leave a voicemail.');
	});

	it('should omit the phone note when no phone number is set', () => {
		const data: ResumeData = {
			...baseResumeData,
			contact: { ...baseResumeData.contact, tel: '', telNote: 'Leave a voicemail.' },
		};
		const { container } = render(<Header resumeData={data} />);
		expect(container.textContent).not.toContain('Leave a voicemail.');
	});

	it('should omit optional contact fields when empty', () => {
		const data: ResumeData = {
			...baseResumeData,
			personalWebsiteUrl: '',
			contact: { email: '', tel: '', social: [] },
		};
		const { container } = render(<Header resumeData={data} />);
		const links = container.querySelectorAll('ul a');
		expect(links.length).toBe(0);
	});
});

describe('WorkExperience', () => {
	const uiWork = ui.work;

	function renderWork(opts: { work?: typeof baseResumeData.work; showDetails?: boolean; present?: string } = {}) {
		return render(
			<WorkExperience
				ariaTechnologies={ui.aria.workTechnologies}
				present={opts.present ?? ui.period.present}
				showDetails={opts.showDetails}
				uiWork={uiWork}
				work={opts.work ?? baseResumeData.work}
			/>,
		);
	}

	it('should render section title', () => {
		const { getByRole } = renderWork();
		expect(getByRole('heading', { name: uiWork.sectionTitle })).not.toBeNull();
	});

	it.each([
		['company name', ['Acme Corp']],
		['job title and period', ['Senior Engineer', 'Jan 2020', 'Present']],
		['badges and achievements', ['Remote', 'Reduced latency by 40%']],
	])('should render %s', (_label, expected) => {
		const { container } = renderWork();
		for (const text of expected) {
			expect(container.textContent).toContain(text);
		}
	});

	it('should label an open employment period with the locale present word', () => {
		const { container } = renderWork({ present: "Aujourd'hui" });
		expect(container.textContent).toContain("Jan 2020 – Aujourd'hui");
		expect(container.textContent).not.toContain('Present');
	});

	it('should render company logo as picture element', () => {
		const { container } = renderWork();
		expect(container.querySelector('picture source')?.getAttribute('srcSet')).toBe('/assets/acme.svg');
	});

	it('should render skills when showDetails is true', () => {
		const { container } = renderWork({ showDetails: true });
		expect(container.textContent).toContain('TypeScript');
		expect(container.textContent).toContain('React');
	});

	it('should render end date when present', () => {
		const { container } = renderWork({ work: [{ ...baseResumeData.work[0], end: 'Dec 2023' }] });
		expect(container.textContent).toContain('Dec 2023');
	});

	it('should not render logo when missing', () => {
		const { container } = renderWork({ work: [{ ...baseResumeData.work[0], logo: undefined }] });
		expect(container.querySelector('picture')).toBeNull();
	});
});

describe('Education', () => {
	function renderEdu() {
		return render(<Education education={baseResumeData.education} sectionTitle={ui.education.sectionTitle} />);
	}

	it('should render section title and school name', () => {
		const { getByRole, container } = renderEdu();
		expect(getByRole('heading', { name: ui.education.sectionTitle })).not.toBeNull();
		expect(container.textContent).toContain('MIT');
	});

	it('should render degree and period', () => {
		const { container } = renderEdu();
		for (const text of ['BSc Computer Science', '2015', '2019']) {
			expect(container.textContent).toContain(text);
		}
	});
});

describe('Skills', () => {
	function renderSkills(showDetails?: boolean) {
		return render(
			<Skills
				ariaSkillsBySection={ui.aria.skillsBySection}
				sectionTitle={ui.skills.sectionTitle}
				showDetails={showDetails}
				skills={baseResumeData.skills}
			/>,
		);
	}

	it('should render section title and skill sections', () => {
		const { getByRole, container } = renderSkills();
		expect(getByRole('heading', { name: ui.skills.sectionTitle })).not.toBeNull();
		for (const text of ['Languages', 'TypeScript', 'Python']) {
			expect(container.textContent).toContain(text);
		}
	});

	it('should show score when showDetails is true', () => {
		const { container } = renderSkills(true);
		expect(container.textContent).toContain('TypeScript (95)');
	});

	it('should not show score when showDetails is false', () => {
		const { container } = renderSkills();
		expect(container.textContent).not.toContain('(95)');
	});
});

describe('Projects', () => {
	function renderProjects(opts: { sideProjects?: typeof baseResumeData.sideProjects; showDetails?: boolean } = {}) {
		return render(
			<Projects
				showDetails={opts.showDetails}
				sideProjects={opts.sideProjects ?? baseResumeData.sideProjects}
				ui={ui}
			/>,
		);
	}

	it('should render section title and visible projects', () => {
		const { getByRole, container } = renderProjects();
		expect(getByRole('heading', { name: ui.sideProjects.sectionTitle })).not.toBeNull();
		expect(container.textContent).toContain('OpenLib');
	});

	it('should hide projects with hidden flag', () => {
		const { container } = renderProjects();
		expect(container.textContent).not.toContain('HiddenProject');
	});

	it('should render project link when url is provided', () => {
		const { container } = renderProjects();
		expect(container.querySelector('a[href="https://openlib.dev"]')).not.toBeNull();
	});

	it('should render project title as plain text when url is null', () => {
		const { container } = renderProjects({ sideProjects: [{ ...baseResumeData.sideProjects[0], url: null }] });
		expect(container.textContent).toContain('OpenLib');
		expect(container.querySelector('a[href]')).toBeNull();
	});

	it('should render badges on project cards', () => {
		const { container } = renderProjects();
		expect(container.textContent).toContain('OSS');
	});

	it('should render skill badges when showDetails is true', () => {
		const { container } = renderProjects({ showDetails: true });
		expect(container.textContent).toContain('Rust');
	});

	it('should render an open period as start to Present', () => {
		const { container } = renderProjects();
		expect(container.textContent).toContain('2024 – Present');
	});

	it('should label an open project period with the locale present word', () => {
		const { container } = render(
			<Projects sideProjects={baseResumeData.sideProjects} ui={{ ...ui, period: { present: "Aujourd'hui" } }} />,
		);
		expect(container.textContent).toContain("2024 – Aujourd'hui");
	});

	it('should render a closed period with its end year', () => {
		const { container } = renderProjects({ sideProjects: [{ ...baseResumeData.sideProjects[0], end: '2025' }] });
		expect(container.textContent).toContain('2024 – 2025');
	});

	it('should omit the period when start is missing', () => {
		const { container } = renderProjects({ sideProjects: [{ ...baseResumeData.sideProjects[0], start: undefined }] });
		expect(container.textContent).not.toContain('Present');
	});
});

describe('Languages', () => {
	it('should append the CEFR level after the stated level', () => {
		const { container } = render(
			<Languages
				languages={[{ language: 'English', level: 'Professional working proficiency', cefr: 'B2' }]}
				sectionTitle="Languages"
			/>,
		);
		expect(container.textContent).toContain('English · Professional working proficiency · B2');
	});

	it('should show the level alone when no CEFR level is given', () => {
		const { container } = render(
			<Languages languages={[{ language: 'French', level: 'Native' }]} sectionTitle="Languages" />,
		);
		expect(container.textContent).toContain('French · Native');
		expect(container.textContent).not.toContain('Native ·');
	});
});
