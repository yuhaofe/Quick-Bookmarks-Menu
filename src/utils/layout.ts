export type PageType = 'folder' | 'search' | 'hidden' | 'options' | 'edit';

export const POPUP_MIN_WIDTH = 320;
export const POPUP_MAX_WIDTH = 800;
export const POPUP_MAX_HEIGHT = 600;
export const HEADER_HEIGHT = 34;
export const FOOTER_HEIGHT = 34;
export const CONTAINER_MAX_HEIGHT = POPUP_MAX_HEIGHT - HEADER_HEIGHT - FOOTER_HEIGHT;
export const LIST_PADDING_Y = 4;
export const ITEM_HEIGHT = 29;
export const HORIZ_COLUMN_WIDTH = 200;
export const MAX_ROWS_PER_COLUMN = 18;

export interface PopupLayout {
  width: number;
  contentWidth: number;
  listHeight: number | null;
  gridHeight: number | null;
  rows: number;
  columns: number;
  columnWidth: number;
  horiz: boolean;
}

export function countVisibleItems(
  items: readonly { id: string }[],
  hidden: readonly string[],
  showHidden: boolean,
): number {
  if (showHidden) {
    return items.length;
  }
  const hiddenSet = new Set(hidden);
  let count = 0;
  for (const item of items) {
    if (!hiddenSet.has(item.id)) {
      count += 1;
    }
  }
  return count;
}

export function calcPopupLayout(options: {
  pageType: PageType;
  scroll: 'x' | 'y';
  itemCount: number;
}): PopupLayout {
  const { pageType, scroll, itemCount } = options;

  if (pageType === 'options' || pageType === 'edit') {
    return {
      width: POPUP_MIN_WIDTH,
      contentWidth: POPUP_MIN_WIDTH,
      listHeight: null,
      gridHeight: null,
      rows: 0,
      columns: 1,
      columnWidth: POPUP_MIN_WIDTH,
      horiz: false,
    };
  }

  const safeCount = Math.max(0, Math.floor(itemCount));

  if (scroll !== 'x') {
    const contentHeight = safeCount === 0 ? 72 : safeCount * ITEM_HEIGHT + LIST_PADDING_Y * 2;
    return {
      width: POPUP_MIN_WIDTH,
      contentWidth: POPUP_MIN_WIDTH,
      listHeight: Math.min(contentHeight, CONTAINER_MAX_HEIGHT),
      gridHeight: null,
      rows: safeCount,
      columns: 1,
      columnWidth: POPUP_MIN_WIDTH,
      horiz: false,
    };
  }

  const columns = Math.max(1, Math.ceil(safeCount / MAX_ROWS_PER_COLUMN));
  const rawContentWidth = columns * HORIZ_COLUMN_WIDTH;
  const width = Math.min(POPUP_MAX_WIDTH, Math.max(POPUP_MIN_WIDTH, rawContentWidth));
  const columnWidth = columns === 1 ? width : HORIZ_COLUMN_WIDTH;
  const contentWidth = columns === 1 ? width : rawContentWidth;
  const rows = safeCount === 0 ? 0 : Math.min(MAX_ROWS_PER_COLUMN, safeCount);
  const gridHeight = rows * ITEM_HEIGHT;
  const contentHeight = rows === 0 ? 72 : gridHeight + LIST_PADDING_Y * 2;

  return {
    width,
    contentWidth,
    listHeight: Math.min(contentHeight, CONTAINER_MAX_HEIGHT),
    gridHeight,
    rows,
    columns,
    columnWidth,
    horiz: true,
  };
}

export function applyPopupWidth(width: number): void {
  const px = `${width}px`;
  document.documentElement.style.width = px;
  document.body.style.width = px;
}
