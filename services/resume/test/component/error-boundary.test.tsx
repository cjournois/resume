import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { ErrorBoundary } from '@/component/error-boundary';
import { fireEvent, render } from '../testing-library';

let consoleErrorSpy: ReturnType<typeof spyOn>;
beforeAll(() => {
	consoleErrorSpy = spyOn(console, 'error').mockImplementation(() => {
		/* stub */
	});
});
afterAll(() => {
	(consoleErrorSpy as { mockRestore: () => void }).mockRestore();
});

describe('ErrorBoundary', () => {
	it('should render children when no error', () => {
		const { container } = render(
			<ErrorBoundary>
				<p>Content</p>
			</ErrorBoundary>,
		);
		expect(container.textContent).toContain('Content');
	});

	it('should render default fallback when child throws', () => {
		const Thrower = () => {
			throw new Error('boom');
		};
		const { container } = render(
			<ErrorBoundary>
				<Thrower />
			</ErrorBoundary>,
		);
		expect(container.textContent).toContain('Something went wrong');
		expect(container.textContent).toContain('Try again');
	});

	it('should render custom fallback when provided', () => {
		const Thrower = () => {
			throw new Error('boom');
		};
		const { container } = render(
			<ErrorBoundary fallback={<p>Custom error</p>}>
				<Thrower />
			</ErrorBoundary>,
		);
		expect(container.textContent).toContain('Custom error');
	});

	it('should render Try again button when error occurs', () => {
		const Thrower = () => {
			throw new Error('boom');
		};
		const { container } = render(
			<ErrorBoundary>
				<Thrower />
			</ErrorBoundary>,
		);
		const btn = container.querySelector('button');
		expect(btn).not.toBeNull();
		expect(btn?.textContent).toBe('Try again');
	});

	it('should render the children again after Try again once they stop throwing', () => {
		let shouldThrow = true;
		const Flaky = () => {
			if (shouldThrow) {
				throw new Error('boom');
			}
			return <p>Recovered</p>;
		};
		const { container, getByRole } = render(
			<ErrorBoundary>
				<Flaky />
			</ErrorBoundary>,
		);
		shouldThrow = false;

		fireEvent.click(getByRole('button', { name: 'Try again' }));

		expect(container.textContent).toBe('Recovered');
	});
});
