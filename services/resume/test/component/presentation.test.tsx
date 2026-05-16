import { describe, expect, it } from 'bun:test';
import { render } from '../testing-library.js';
import { ForgejoIcon } from '@/component/icons/forgejo-icon';
import { GitHubIcon } from '@/component/icons/github-icon';
import { LinkedInIcon } from '@/component/icons/linkedin-icon';
import { Summary } from '@/component/resume/summary';
import { Badge } from '@/component/ui/badge';
import { Button } from '@/component/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/component/ui/card';
import { Section } from '@/component/ui/section';

describe('Card', () => {
	it('should render compound card layout with merged class names', () => {
		const { container, getByRole } = render(
			<Card className="card-root" data-testid="card">
				<CardHeader className="hdr">
					<CardTitle>Title</CardTitle>
					<CardDescription>Desc</CardDescription>
				</CardHeader>
				<CardContent className="body">Inner</CardContent>
			</Card>,
		);
		const root = container.querySelector('[data-testid="card"]');
		expect(root?.className).toContain('card-root');
		expect(getByRole('heading', { name: 'Title' })).not.toBeNull();
		expect(container.textContent).toContain('Desc');
		expect(container.textContent).toContain('Inner');
		const hdr = container.querySelector('.hdr');
		expect(hdr?.className).toContain('flex');
		const body = container.querySelector('.body');
		expect(body?.className).toContain('text-pretty');
	});
});

describe('Section', () => {
	it('should render a section element with merged class names', () => {
		const { container } = render(
			<Section className="extra" data-testid="sec">
				<p>child</p>
			</Section>,
		);
		const section = container.querySelector('section');
		expect(section).not.toBeNull();
		expect(section?.className).toContain('extra');
		expect(section?.textContent).toContain('child');
	});
});

describe('Summary', () => {
	it('should render the about heading and summary body', () => {
		const { getByRole, getByText } = render(<Summary summary="Built platforms." />);
		expect(getByRole('heading', { name: 'About' })).not.toBeNull();
		expect(getByText('Built platforms.')).not.toBeNull();
	});

	it('should forward a custom section className', () => {
		const { container } = render(<Summary className="custom-block" summary="Hi" />);
		const section = container.querySelector('section');
		expect(section?.className).toContain('custom-block');
	});
});

describe('GitHubIcon', () => {
	it('should render an accessible GitHub glyph', () => {
		const { getByTitle, container } = render(<GitHubIcon data-testid="gh" />);
		expect(getByTitle('GitHub')).not.toBeNull();
		expect(container.querySelector('[data-testid="gh"]')).not.toBeNull();
	});
});

describe('LinkedInIcon', () => {
	it('should render an accessible LinkedIn glyph', () => {
		const { getByTitle, container } = render(<LinkedInIcon data-testid="li" />);
		expect(getByTitle('LinkedIn')).not.toBeNull();
		expect(container.querySelector('[data-testid="li"]')).not.toBeNull();
	});
});

describe('ForgejoIcon', () => {
	it('should render an accessible Forgejo glyph', () => {
		const { getByTitle, container } = render(<ForgejoIcon data-testid="fj" />);
		expect(getByTitle('Forgejo')).not.toBeNull();
		expect(container.querySelector('[data-testid="fj"]')).not.toBeNull();
	});
});

describe('Button', () => {
	it('should merge variant and size classes on the native button', () => {
		const { getByRole } = render(
			<Button data-testid="btn" size="sm" type="button" variant="outline">
				Click
			</Button>,
		);
		const btn = getByRole('button', { name: 'Click' });
		expect(btn.className).toContain('outline');
		expect(btn.className).toContain('h-9');
	});

	it('should use type submit when requested', () => {
		const { getByRole } = render(<Button type="submit">Send</Button>);
		expect(getByRole('button', { name: 'Send' }).getAttribute('type')).toBe('submit');
	});

	it('should merge classes onto a single child when asChild is true', () => {
		const { container } = render(
			<Button asChild type="button" variant="ghost">
				<a className="link-base" href="https://example.com">
					Link
				</a>
			</Button>,
		);
		const anchor = container.querySelector('a[href="https://example.com"]');
		expect(anchor).not.toBeNull();
		expect(anchor?.className).toContain('link-base');
		expect(anchor?.className.length).toBeGreaterThan('link-base'.length);
	});
});

describe('Badge', () => {
	it.each([
		['default', undefined],
		['destructive', 'destructive'],
		['outline', 'outline'],
		['secondary', 'secondary'],
	] as const)('should apply the %s variant styles', (label, variant) => {
		const { container } = render(
			<Badge data-testid="b" {...(variant !== undefined ? { variant } : {})}>
				{label}
			</Badge>,
		);
		const el = container.querySelector('[data-testid="b"]');
		expect(el?.textContent).toBe(label);
		expect(el?.className.length).toBeGreaterThan(0);
	});
});
