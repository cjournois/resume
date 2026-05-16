import { ErrorBoundary } from '@/component/error-boundary';
import { ResumeDataProvider } from '@/context/resume-data-context';
import { ResumePage } from '@/page/resume-page';

const App = () => (
	<ResumeDataProvider>
		<ErrorBoundary>
			<ResumePage />
		</ErrorBoundary>
	</ResumeDataProvider>
);

export default App;
