import raw from '../public/data/en/ui.json';
import { assertResumeUiPayload } from '@/util/resume/resume-ui-validate';

export const mockResumeUi = assertResumeUiPayload(raw);
