import { describe, expect, it } from 'vitest';
import {
  applyPopupWidth,
  CONTAINER_MAX_HEIGHT,
  calcPopupLayout,
  countVisibleItems,
  FOOTER_HEIGHT,
  HEADER_HEIGHT,
  MAX_ROWS_PER_COLUMN,
  POPUP_MAX_HEIGHT,
  POPUP_MAX_WIDTH,
  POPUP_MIN_WIDTH,
} from './layout';

describe('layout constants', () => {
  it('preserves 18 rows per column while capping popup height at 600px', () => {
    expect(HEADER_HEIGHT + CONTAINER_MAX_HEIGHT + FOOTER_HEIGHT).toBe(POPUP_MAX_HEIGHT);
    expect(MAX_ROWS_PER_COLUMN).toBe(18);
  });
});

describe('countVisibleItems', () => {
  const items = [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }];

  it('excludes hidden items when showHidden is false', () => {
    expect(countVisibleItems(items, ['2', '4'], false)).toBe(2);
    expect(countVisibleItems(items, [], false)).toBe(4);
  });

  it('includes all items when showHidden is true', () => {
    expect(countVisibleItems(items, ['2', '4'], true)).toBe(4);
  });
});

describe('calcPopupLayout', () => {
  it('uses fixed min width and auto height for options page', () => {
    expect(calcPopupLayout({ pageType: 'options', scroll: 'x', itemCount: 100 })).toEqual({
      width: POPUP_MIN_WIDTH,
      contentWidth: POPUP_MIN_WIDTH,
      listHeight: null,
      gridHeight: null,
      rows: 0,
      columns: 1,
      columnWidth: POPUP_MIN_WIDTH,
      horiz: false,
    });
  });

  it('computes vertical layout capped at container max height', () => {
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'y', itemCount: 5 })).toEqual({
      width: 300,
      contentWidth: 300,
      listHeight: 150,
      gridHeight: null,
      rows: 5,
      columns: 1,
      columnWidth: 300,
      horiz: false,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'y', itemCount: 40 })).toEqual({
      width: 300,
      contentWidth: 300,
      listHeight: CONTAINER_MAX_HEIGHT,
      gridHeight: null,
      rows: 40,
      columns: 1,
      columnWidth: 300,
      horiz: false,
    });
  });

  it('computes definite horizontal grid dimensions preserving 18 rows per column', () => {
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 0 })).toEqual({
      width: 300,
      contentWidth: 300,
      listHeight: 0,
      gridHeight: 0,
      rows: 0,
      columns: 1,
      columnWidth: 300,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 3 })).toEqual({
      width: 300,
      contentWidth: 300,
      listHeight: 90,
      gridHeight: 90,
      rows: 3,
      columns: 1,
      columnWidth: 300,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 18 })).toEqual({
      width: 300,
      contentWidth: 300,
      listHeight: CONTAINER_MAX_HEIGHT,
      gridHeight: 540,
      rows: 18,
      columns: 1,
      columnWidth: 300,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 19 })).toEqual({
      width: 400,
      contentWidth: 400,
      listHeight: CONTAINER_MAX_HEIGHT,
      gridHeight: 540,
      rows: 18,
      columns: 2,
      columnWidth: 200,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 36 })).toEqual({
      width: 400,
      contentWidth: 400,
      listHeight: CONTAINER_MAX_HEIGHT,
      gridHeight: 540,
      rows: 18,
      columns: 2,
      columnWidth: 200,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 54 })).toEqual({
      width: 600,
      contentWidth: 600,
      listHeight: CONTAINER_MAX_HEIGHT,
      gridHeight: 540,
      rows: 18,
      columns: 3,
      columnWidth: 200,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 55 })).toEqual({
      width: POPUP_MAX_WIDTH,
      contentWidth: 800,
      listHeight: CONTAINER_MAX_HEIGHT,
      gridHeight: 540,
      rows: 18,
      columns: 4,
      columnWidth: 200,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 100 })).toEqual({
      width: POPUP_MAX_WIDTH,
      contentWidth: 1200,
      listHeight: CONTAINER_MAX_HEIGHT,
      gridHeight: 540,
      rows: 18,
      columns: 6,
      columnWidth: 200,
      horiz: true,
    });
  });

  it('applies explicit width to both documentElement and body', () => {
    applyPopupWidth(800);
    expect(document.documentElement.style.width).toBe('800px');
    expect(document.body.style.width).toBe('800px');
  });
});
