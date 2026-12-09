import { Section } from '@/component/ui/section';
import type { ResumeData } from '@/util/types';

interface LanguagesProps {
	readonly languages: NonNullable<ResumeData['languages']>;
	readonly sectionTitle: string;
}

export const Languages = ({ languages, sectionTitle }: LanguagesProps) => (
	<Section>
		<h2
			className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground/60 print:break-after-avoid print:tracking-normal"
			id="languages-section"
		>
			{sectionTitle}
		</h2>
		<ul aria-labelledby="languages-section" className="flex flex-wrap gap-x-6 gap-y-1 text-sm print:text-[12px]">
			{languages.map(({ language, level, cefr }) => (
				<li key={language}>
					<span className="font-semibold">{language}</span>
					<span className="text-foreground/70">
						{' '}
						· {level}
						{cefr ? ` · ${cefr}` : null}
					</span>
				</li>
			))}
		</ul>
	</Section>
);
