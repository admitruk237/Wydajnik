import { useEffect } from 'react';
import { UNDO_SHORTCUT_KEY } from './constants';

function isUndoShortcut(event: KeyboardEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    event.key.toLowerCase() === UNDO_SHORTCUT_KEY
  );
}

export function useUndoShortcut(onUndo: () => void): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!isUndoShortcut(event) || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      onUndo();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onUndo]);
}
