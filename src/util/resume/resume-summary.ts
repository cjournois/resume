import type { ResumeData } from '@/util/types';

export function primaryResumeSummary(data: ResumeData): string {
	return data.summary || data.about;
}
