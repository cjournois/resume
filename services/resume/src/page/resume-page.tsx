import { useEffect, useState } from 'react';
import { CommandMenu } from '@/component/command-menu';
import { Education } from '@/component/resume/education';
import { Header } from '@/component/resume/header';
import { Languages } from '@/component/resume/languages';
import { Projects } from '@/component/resume/sideProjects';
import { Skills } from '@/component/resume/skills';
import { Summary } from '@/component/resume/summary';
import { WorkExperience } from '@/component/resume/work-experience';
import { useResumeDataContext } from '@/context/resume-data-context';
import { fallbackResumeUiPage } from '@/util/locale/fallback-ui-en';
import { getResumeViews, localeDisplayLabel } from '@/util/locale/locales';
import { readStoredBoolean, SKILLS_DETAILS_STORAGE_KEY, writeStoredBoolean } from '@/util/prefs/resume-prefs';
import { installPrintTitle, shortName } from '@/util/print/print-title';
import type { ResumeData, ResumeUiCommandStrings } from '@/util/types';

function getCommandMenuLinks(resumeData: ResumeData, command: ResumeUiCommandStrings) {
	return [
		...(resumeData.personalWebsiteUrl ? [{ url: resumeData.personalWebsiteUrl, title: command.personalWebsite }] : []),
		...resumeData.contact.social.map((socialMediaLink) => ({
			url: socialMediaLink.url,
			title: socialMediaLink.name,
		})),
	];
}

export const ResumePage = () => {
	const { resumeData, loadingError, locale, locales, view, setLocale, setView } = useResumeDataContext();
	const [showSkillsDetails, setShowSkillsDetails] = useState(false);

	useEffect(() => {
		if (!resumeData) {
			return;
		}
		const stored = readStoredBoolean(SKILLS_DETAILS_STORAGE_KEY);
		if (stored !== null) {
			setShowSkillsDetails(stored);
			return;
		}
		setShowSkillsDetails(resumeData.masterdata?.default.showSkillsDetails ?? false);
	}, [resumeData]);

	useEffect(() => {
		if (!resumeData) {
			return;
		}
		const printTitle = resumeData.ui.page.printTitle.replaceAll('{name}', shortName(resumeData.name));
		return installPrintTitle(resumeData.view ? `${printTitle} - ${resumeData.view.label}` : printTitle);
	}, [resumeData]);

	if (loadingError) {
		return (
			<main className="container relative mx-auto flex min-h-screen items-center justify-center p-4 md:p-16">
				<p className="font-mono text-sm text-red-500">
					{fallbackResumeUiPage.loadError} {loadingError}
				</p>
			</main>
		);
	}

	if (!resumeData) {
		return (
			<main className="container relative mx-auto flex min-h-screen items-center justify-center p-4 md:p-16">
				<p className="font-mono text-sm text-foreground/70">{fallbackResumeUiPage.loading}</p>
			</main>
		);
	}

	const { ui } = resumeData;

	return (
		<main
			className="container relative mx-auto scroll-my-12 overflow-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-10 print:p-0"
			id="main-content"
		>
			<section
				aria-label={ui.aria.resumeContent}
				className="mx-auto w-full max-w-4xl space-y-7 p-4 sm:p-6 lg:space-y-8 lg:p-8 print:max-w-none print:space-y-3 print:p-0"
			>
				<Header resumeData={resumeData} />

				<div className="space-y-7 print:space-y-3 lg:space-y-8">
					<Summary sectionTitle={ui.summary.sectionTitle} summary={resumeData.summary} />
					<WorkExperience
						ariaTechnologies={ui.aria.workTechnologies}
						present={ui.period.present}
						showDetails={showSkillsDetails}
						uiWork={ui.work}
						work={resumeData.work}
					/>
					<Education education={resumeData.education} sectionTitle={ui.education.sectionTitle} />
					{resumeData.languages && resumeData.languages.length > 0 ? (
						<Languages languages={resumeData.languages} sectionTitle={ui.languages.sectionTitle} />
					) : null}
					<Skills
						ariaSkillsBySection={ui.aria.skillsBySection}
						sectionTitle={ui.skills.sectionTitle}
						showDetails={showSkillsDetails}
						skills={resumeData.skills}
					/>
					<Projects showDetails={showSkillsDetails} sideProjects={resumeData.sideProjects} ui={ui} />
				</div>
			</section>

			<nav aria-label={ui.aria.quickNav} className="print:hidden">
				<CommandMenu
					closeDialogAria={ui.aria.closeDialog}
					command={ui.command}
					commandKeywords={ui.commandKeywords}
					currentLocale={locale ?? undefined}
					currentView={view}
					links={getCommandMenuLinks(resumeData, ui.command)}
					locales={locales.map((code) => ({
						code,
						label: localeDisplayLabel(code),
					}))}
					settings={[
						{
							title: showSkillsDetails ? ui.command.skillsHideDetails : ui.command.skillsShowDetails,
							onSelect: () => {
								setShowSkillsDetails((value) => {
									const next = !value;
									writeStoredBoolean(SKILLS_DETAILS_STORAGE_KEY, next);
									return next;
								});
							},
						},
					]}
					themeDefault={resumeData.masterdata?.default.theme ?? 'system'}
					views={locale ? getResumeViews(locale) : []}
					onSelectLocale={setLocale}
					onSelectView={setView}
				/>
			</nav>
		</main>
	);
};
