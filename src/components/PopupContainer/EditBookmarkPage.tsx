import { useEffect, useRef, useState } from 'preact/hooks';
import { canEditBookmarkNode, validateBookmarkEdit } from '../../utils/edit';
import './EditBookmarkPage.scss';

export interface BookmarkEditSavedInfo {
  id: string;
  title: string;
  undoChanges: chrome.bookmarks.UpdateChanges;
}

interface EditBookmarkPageProps {
  bookmarkId: string;
  onHeaderTitleChange: (title: string) => void;
  onSaved: (info: BookmarkEditSavedInfo) => void;
  onCancel: () => void;
}

export default function EditBookmarkPage(props: EditBookmarkPageProps) {
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [node, setNode] = useState<chrome.bookmarks.BookmarkTreeNode | null>(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const onCancelRef = useRef(props.onCancel);
  const onHeaderTitleChangeRef = useRef(props.onHeaderTitleChange);
  onCancelRef.current = props.onCancel;
  onHeaderTitleChangeRef.current = props.onHeaderTitleChange;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setUnavailable(false);
    setError('');

    chrome.bookmarks
      .get(props.bookmarkId)
      .then((results) => {
        if (cancelled) {
          return;
        }
        const first = results[0];
        if (!first || !canEditBookmarkNode(first)) {
          setUnavailable(true);
          setLoading(false);
          onHeaderTitleChangeRef.current(chrome.i18n.getMessage('edit_bookmark_title'));
          return;
        }
        setNode(first);
        setTitle(first.title);
        setUrl(first.url ?? '');
        setLoading(false);
        onHeaderTitleChangeRef.current(
          chrome.i18n.getMessage(first.url ? 'edit_bookmark_title' : 'edit_folder_title'),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setUnavailable(true);
          setLoading(false);
          onHeaderTitleChangeRef.current(chrome.i18n.getMessage('edit_bookmark_title'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [props.bookmarkId]);

  useEffect(() => {
    if (!loading && !unavailable && node) {
      titleInputRef.current?.focus();
    }
  }, [loading, unavailable, node]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        onCancelRef.current();
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);

  if (loading) {
    return <div className="edit-page" aria-busy="true" />;
  }

  if (unavailable || !node) {
    return (
      <div className="edit-page">
        <p className="edit-unavailable">{chrome.i18n.getMessage('edit_unavailable')}</p>
        <div className="edit-actions">
          <button type="button" className="edit-btn-secondary" onClick={props.onCancel}>
            {chrome.i18n.getMessage('back')}
          </button>
        </div>
      </div>
    );
  }

  const isFolder = !node.url;

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (saving) {
      return;
    }
    const validation = validateBookmarkEdit({
      isFolder,
      originalTitle: node.title,
      originalUrl: node.url,
      draftTitle: title,
      draftUrl: url,
    });
    if (!validation.ok) {
      setError(chrome.i18n.getMessage(validation.errorKey));
      return;
    }
    if (!validation.changes || !validation.undoChanges) {
      props.onCancel();
      return;
    }

    setError('');
    setSaving(true);
    try {
      await chrome.bookmarks.update(node.id, validation.changes);
      props.onSaved({
        id: node.id,
        title: validation.nextTitle,
        undoChanges: validation.undoChanges,
      });
    } catch {
      setError(chrome.i18n.getMessage('edit_save_failed'));
      setSaving(false);
    }
  };

  return (
    <form className="edit-page" onSubmit={handleSubmit} noValidate>
      <div className="edit-field">
        <label className="edit-label" for="edit-bookmark-name">
          {chrome.i18n.getMessage('edit_name_label')}
        </label>
        <input
          ref={titleInputRef}
          id="edit-bookmark-name"
          type="text"
          className="edit-input"
          value={title}
          spellcheck={false}
          disabled={saving}
          onInput={(e) => {
            if (e.currentTarget instanceof HTMLInputElement) {
              setTitle(e.currentTarget.value);
              if (error) {
                setError('');
              }
            }
          }}
        />
      </div>

      {!isFolder && (
        <div className="edit-field">
          <label className="edit-label" for="edit-bookmark-url">
            {chrome.i18n.getMessage('edit_url_label')}
          </label>
          <input
            id="edit-bookmark-url"
            type="text"
            inputMode="url"
            className="edit-input"
            value={url}
            spellcheck={false}
            disabled={saving}
            onInput={(e) => {
              if (e.currentTarget instanceof HTMLInputElement) {
                setUrl(e.currentTarget.value);
                if (error) {
                  setError('');
                }
              }
            }}
          />
        </div>
      )}

      {error && (
        <p className="edit-error" role="alert">
          {error}
        </p>
      )}

      <div className="edit-actions">
        <button
          type="button"
          className="edit-btn-secondary"
          disabled={saving}
          onClick={props.onCancel}
        >
          {chrome.i18n.getMessage('edit_cancel')}
        </button>
        <button type="submit" className="edit-btn-primary" disabled={saving}>
          {chrome.i18n.getMessage('edit_save')}
        </button>
      </div>
    </form>
  );
}
