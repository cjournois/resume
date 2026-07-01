import { assertResumeUiPayload } from '@/util/resume/resume-ui-validate';
import raw from '../public/data/en/ui.json';

export const mockResumeUi = assertResumeUiPayload(raw);
