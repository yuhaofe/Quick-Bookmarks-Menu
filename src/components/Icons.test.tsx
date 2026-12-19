import { render } from 'preact';
import { describe, expect, it } from 'vitest';
import {
  BookmarkIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  PencilIcon,
  SearchIcon,
  SettingsIcon,
} from './Icons';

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

  it('normalizes optical stroke width across icon sizes and refined icons', () => {
    const container = document.createElement('div');
    render(
      <>
        <ChevronRightIcon size={13} />
        <ChevronDownIcon size={14} />
        <SearchIcon size={18} />
        <BookmarkIcon size={16} />
        <SettingsIcon size={16} />
        <PencilIcon size={15} />
      </>,
      container,
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs[0]?.getAttribute('stroke-width')).toBe('1.78');
    expect(svgs[1]?.getAttribute('stroke-width')).toBe('1.66');
    expect(svgs[2]?.getAttribute('stroke-width')).toBe('1.47');
    expect(svgs[3]?.getAttribute('stroke-width')).toBe('1.5');
    expect(svgs[4]?.getAttribute('stroke-width')).toBe('1.5');
    expect(svgs[5]?.getAttribute('stroke-width')).toBe('1.76');
    expect(svgs[5]?.getAttribute('stroke-linecap')).toBe('round');
    expect(svgs[5]?.getAttribute('stroke-linejoin')).toBe('round');
  });
});
