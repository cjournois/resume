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
							<h2 className="mb-4 text-2xl font-bold">
								Something went wrong
							</h2>

							<p className="mb-4 text-muted-foreground">
								We apologize for the inconvenience. Please try refreshing the
								page.
							</p>

							<button
								className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
								type="button"
								onClick={() => { this.setState({ hasError: false }); }}
							>
								Try again
							</button>
						</div>
					</div>
				)
			);
		}

		return children;
	}
}
