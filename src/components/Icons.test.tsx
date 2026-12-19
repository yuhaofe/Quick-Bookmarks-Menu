import { render } from 'preact';
import { describe, expect, it } from 'vitest';
import { ChevronRightIcon, FolderIcon, SearchIcon, SettingsIcon } from './Icons';

describe('Icons', () => {
  it('emits lowercase kebab-case SVG stroke attributes for Preact DOM rendering', () => {
    const container = document.createElement('div');
    render(<FolderIcon size={16} />, container);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('stroke-width')).toBe('1.65');
    expect(svg?.getAttribute('stroke-linecap')).toBe('round');
    expect(svg?.getAttribute('stroke-linejoin')).toBe('round');
    expect(svg?.getAttribute('strokeWidth')).toBeNull();
    expect(svg?.getAttribute('strokeLinecap')).toBeNull();
    expect(svg?.getAttribute('strokeLinejoin')).toBeNull();
  });

  it('normalizes optical stroke width across icon sizes and dense icons', () => {
    const container = document.createElement('div');
    render(
      <>
        <ChevronRightIcon size={13} />
        <SearchIcon size={18} />
        <SettingsIcon size={16} />
      </>,
      container,
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs[0]?.getAttribute('stroke-width')).toBe('2.03');
    expect(svgs[1]?.getAttribute('stroke-width')).toBe('1.47');
    expect(svgs[2]?.getAttribute('stroke-width')).toBe('1.5');
  });
});
