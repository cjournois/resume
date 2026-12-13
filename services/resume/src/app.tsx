import { ErrorBoundary } from '@/component/error-boundary';
import { ResumeDataProvider } from '@/context/resume-data-context';
import { ResumePage } from '@/page/resume-page';
import type { InitialResumeRoute } from '@/util/resume/initial-route';

const App = ({ initial }: { readonly initial?: InitialResumeRoute }) => (
	<ResumeDataProvider initial={initial}>
		<ErrorBoundary>
			<ResumePage />
		</ErrorBoundary>
	</ResumeDataProvider>
);

export default App;
