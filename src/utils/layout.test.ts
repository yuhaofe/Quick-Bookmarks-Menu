import { describe, expect, it } from 'vitest';
import {
  applyPopupWidth,
  CONTAINER_MAX_HEIGHT,
  calcPopupLayout,
  countVisibleItems,
  FOOTER_HEIGHT,
  HEADER_HEIGHT,
  ITEM_HEIGHT,
  LIST_PADDING_Y,
  MAX_ROWS_PER_COLUMN,
  POPUP_MAX_HEIGHT,
  POPUP_MAX_WIDTH,
  POPUP_MIN_WIDTH,
} from './layout';

describe('layout constants', () => {
  it('preserves 18 rows per column completely unclipped inside 600px', () => {
    expect(HEADER_HEIGHT + CONTAINER_MAX_HEIGHT + FOOTER_HEIGHT).toBe(POPUP_MAX_HEIGHT);
    expect(MAX_ROWS_PER_COLUMN).toBe(18);
    expect(MAX_ROWS_PER_COLUMN * ITEM_HEIGHT + LIST_PADDING_Y * 2).toBeLessThanOrEqual(
      CONTAINER_MAX_HEIGHT,
    );
    expect(
      HEADER_HEIGHT + MAX_ROWS_PER_COLUMN * ITEM_HEIGHT + LIST_PADDING_Y * 2 + FOOTER_HEIGHT,
    ).toBe(598);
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
  it('uses fixed min width (320px) and auto height for options page', () => {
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
    expect(POPUP_MIN_WIDTH).toBe(320);
  });

  it('computes vertical layout capped at container max height with list padding', () => {
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'y', itemCount: 0 })).toEqual({
      width: 320,
      contentWidth: 320,
      listHeight: 72,
      gridHeight: null,
      rows: 0,
      columns: 1,
      columnWidth: 320,
      horiz: false,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'y', itemCount: 5 })).toEqual({
      width: 320,
      contentWidth: 320,
      listHeight: 5 * ITEM_HEIGHT + LIST_PADDING_Y * 2,
      gridHeight: null,
      rows: 5,
      columns: 1,
      columnWidth: 320,
      horiz: false,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'y', itemCount: 40 })).toEqual({
      width: 320,
      contentWidth: 320,
      listHeight: CONTAINER_MAX_HEIGHT,
      gridHeight: null,
      rows: 40,
      columns: 1,
      columnWidth: 320,
      horiz: false,
    });
  });

  it('computes definite horizontal grid dimensions preserving 18 rows per column', () => {
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 0 })).toEqual({
      width: 320,
      contentWidth: 320,
      listHeight: 72,
      gridHeight: 0,
      rows: 0,
      columns: 1,
      columnWidth: 320,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 3 })).toEqual({
      width: 320,
      contentWidth: 320,
      listHeight: 3 * ITEM_HEIGHT + LIST_PADDING_Y * 2,
      gridHeight: 3 * ITEM_HEIGHT,
      rows: 3,
      columns: 1,
      columnWidth: 320,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 18 })).toEqual({
      width: 320,
      contentWidth: 320,
      listHeight: 530,
      gridHeight: 522,
      rows: 18,
      columns: 1,
      columnWidth: 320,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 19 })).toEqual({
      width: 400,
      contentWidth: 400,
      listHeight: 530,
      gridHeight: 522,
      rows: 18,
      columns: 2,
      columnWidth: 200,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 54 })).toEqual({
      width: 600,
      contentWidth: 600,
      listHeight: 530,
      gridHeight: 522,
      rows: 18,
      columns: 3,
      columnWidth: 200,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 55 })).toEqual({
      width: POPUP_MAX_WIDTH,
      contentWidth: 800,
      listHeight: 530,
      gridHeight: 522,
      rows: 18,
      columns: 4,
      columnWidth: 200,
      horiz: true,
    });
    expect(calcPopupLayout({ pageType: 'folder', scroll: 'x', itemCount: 100 })).toEqual({
      width: POPUP_MAX_WIDTH,
      contentWidth: 1200,
      listHeight: 530,
      gridHeight: 522,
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
