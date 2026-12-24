import { useState } from 'react';

interface UseUnsavedChangesGuardResult {
  isConfirmOpen: boolean;
  handleDirtyChange: (isDirty: boolean) => void;
  handleOpenChange: (open: boolean) => void;
  handleKeepEditing: () => void;
  handleDiscard: () => void;
  handleSaved: () => void;
}

export function useUnsavedChangesGuard(
  onOpenChange: (open: boolean) => void
): UseUnsavedChangesGuardResult {
  const [isDirty, setIsDirty] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  function close() {
    setIsDirty(false);
    setIsConfirmOpen(false);
    onOpenChange(false);
  }

  function handleOpenChange(open: boolean) {
    if (open) {
      onOpenChange(true);
      return;
    }
    if (isDirty) {
      setIsConfirmOpen(true);
      return;
    }
    close();
  }

  return {
    isConfirmOpen,
    handleDirtyChange: setIsDirty,
    handleOpenChange,
    handleKeepEditing: () => setIsConfirmOpen(false),
    handleDiscard: close,
    handleSaved: close,
  };
}
