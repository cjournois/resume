import type { ResumeData } from '@/util/types';

export function primaryResumeSummary(data: Pick<ResumeData, 'summary' | 'about'>): string {
	return data.summary || data.about;
}
