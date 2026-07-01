import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { Avatar } from '@/component/avatar';
import { ErrorBoundary } from '@/component/error-boundary';
import { Dialog, DialogCloseButton, DialogContent } from '@/component/ui/dialog';
import { fireEvent, render } from '../testing-library';

// Suppress React's console.error for ErrorBoundary tests (expected errors)
let consoleErrorSpy: ReturnType<typeof spyOn>;
beforeAll(() => {
	consoleErrorSpy = spyOn(console, 'error').mockImplementation(() => {
		/* stub */
	});
});
afterAll(() => {
	(consoleErrorSpy as { mockRestore: () => void }).mockRestore();
});

describe('Avatar', () => {
	it('should render image when src is provided', () => {
		const { container } = render(<Avatar alt="Profile" fallback="JD" src="https://example.com/photo.jpg" />);
		const img = container.querySelector('img');
		expect(img).not.toBeNull();
		expect(img?.getAttribute('src')).toBe('https://example.com/photo.jpg');
		expect(img?.getAttribute('alt')).toBe('Profile');
	});

	it('should render fallback initials when src is empty', () => {
		const { container } = render(<Avatar alt="Profile" fallback="JD" src="" />);
		expect(container.querySelector('img')).toBeNull();
		expect(container.textContent).toContain('JD');
	});

	it('should render fallback when image errors', () => {
		const { container } = render(<Avatar alt="Profile" fallback="JD" src="https://broken.example.com/404.jpg" />);
		const img = container.querySelector('img');
		expect(img).not.toBeNull();
		if (!img) {
			throw new Error('img not found');
		}
		fireEvent.error(img);
		expect(container.textContent).toContain('JD');
	});

	it('should merge custom className', () => {
		const { container } = render(
			<Avatar alt="Profile" className="custom-size" fallback="JD" src="https://example.com/photo.jpg" />,
		);
		const root = container.firstElementChild;
		expect(root?.getAttribute('class')).toContain('custom-size');
	});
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
});

describe('Dialog', () => {
	it('should not render content when closed', () => {
		const { container } = render(
			<Dialog open={false}>
				<DialogContent>Hidden content</DialogContent>
			</Dialog>,
		);
		expect(container.textContent).not.toContain('Hidden content');
	});

	it('should render content when open', () => {
		const { container } = render(
			<Dialog open>
				<DialogContent>Visible content</DialogContent>
			</Dialog>,
		);
		expect(container.textContent).toContain('Visible content');
	});

	it('should render close button by default', () => {
		const { container } = render(
			<Dialog open>
				<DialogContent>Content</DialogContent>
			</Dialog>,
		);
		const closeBtn = container.querySelector('button[aria-label="Close"]');
		expect(closeBtn).not.toBeNull();
	});

	it('should hide close button when hideClose is true', () => {
		const { container } = render(
			<Dialog open>
				<DialogContent hideClose>Content</DialogContent>
			</Dialog>,
		);
		const buttons = container.querySelectorAll('button[aria-label="Close"]');
		expect(buttons.length).toBe(0);
	});

	it('should close dialog when backdrop is clicked', () => {
		let closed = false;
		const { container } = render(
			<Dialog
				open
				onOpenChange={(o) => {
					if (!o) {
						closed = true;
					}
				}}
			>
				<DialogContent>Content</DialogContent>
			</Dialog>,
		);
		const backdrop = container.querySelector('[aria-hidden="true"]');
		expect(backdrop).not.toBeNull();
		if (!backdrop) {
			throw new Error('backdrop not found');
		}
		fireEvent.click(backdrop);
		expect(closed).toBe(true);
	});
});

describe('DialogCloseButton', () => {
	it('should render nothing outside Dialog context', () => {
		const { container } = render(<DialogCloseButton />);
		expect(container.innerHTML).toBe('');
	});

	it('should render button and close dialog on click', () => {
		let closed = false;
		const { getByRole } = render(
			<Dialog
				open
				onOpenChange={(o) => {
					if (!o) {
						closed = true;
					}
				}}
			>
				<DialogContent hideClose>
					<DialogCloseButton ariaLabel="Dismiss" />
				</DialogContent>
			</Dialog>,
		);
		const btn = getByRole('button', { name: 'Dismiss' });
		expect(btn).not.toBeNull();
		fireEvent.click(btn);
		expect(closed).toBe(true);
	});
});
