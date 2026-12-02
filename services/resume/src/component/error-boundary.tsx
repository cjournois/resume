import { Button } from '@cjournois/ui-components-ts';

import { Component, type ReactNode } from 'react';

interface Props {
	readonly children: ReactNode;
	readonly fallback?: ReactNode;
}

interface State {
	hasError: boolean;
	error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
	public static getDerivedStateFromError(error: Error): State {
		return { hasError: true, error };
	}

	public state: State = { hasError: false };

	public render() {
		const { hasError } = this.state;
		const { children, fallback } = this.props;

		if (hasError) {
			return (
				fallback ?? (
					<div className="flex min-h-screen flex-col items-center justify-center p-4">
						<div className="max-w-md text-center">
							<h2 className="mb-4 text-2xl font-bold">Something went wrong</h2>

							<p className="mb-4 text-muted-foreground">
								We apologize for the inconvenience. Please try refreshing the page.
							</p>

							<Button
								onClick={() => {
									this.setState({ hasError: false });
								}}
							>
								Try again
							</Button>
						</div>
					</div>
				)
			);
		}

		return children;
	}
}
