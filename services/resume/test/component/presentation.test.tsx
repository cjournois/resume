import { describe, expect, it } from 'bun:test';
import { ForgejoIcon } from '@/component/icons/forgejo-icon';
import { GitHubIcon } from '@/component/icons/github-icon';
import { LinkedInIcon } from '@/component/icons/linkedin-icon';
import { Summary } from '@/component/resume/summary';
import { Section } from '@/component/ui/section';
import { render } from '../testing-library';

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
		const { getByRole, getByText } = render(<Summary sectionTitle="À propos" summary="Built platforms." />);
		expect(getByRole('heading', { name: 'À propos' })).not.toBeNull();
		expect(getByText('Built platforms.')).not.toBeNull();
	});

	it('should forward a custom section className', () => {
		const { container } = render(<Summary className="custom-block" sectionTitle="About" summary="Hi" />);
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
