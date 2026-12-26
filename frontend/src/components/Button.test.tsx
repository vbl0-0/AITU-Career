import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Button from './Button';

describe('Button', () => {
  it('renders a primary button and passes native attributes through', () => {
    const html = renderToStaticMarkup(<Button type="submit" disabled>Save</Button>);
    expect(html).toMatch(/^<button [^>]*type="submit"/);
    expect(html).toContain('disabled=""');
    expect(html).toContain('bg-primary');
  });

  it('styles its child when asChild is set, without a button around a link', () => {
    const html = renderToStaticMarkup(<Button asChild variant="secondary"><a href="/jobs">Jobs</a></Button>);
    expect(html).toMatch(/^<a [^>]*href="\/jobs"[^>]*>Jobs<\/a>$/);
    expect(html).toContain('bg-card');
  });

  it('lets className replace a conflicting default', () => {
    const html = renderToStaticMarkup(<Button className="px-8">Wide</Button>);
    expect(html).toContain('px-8');
    expect(html).not.toContain('px-4');
  });
});
