import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard';

describe('useUnsavedChangesGuard', () => {
  it('closes immediately when there are no unsaved changes', () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useUnsavedChangesGuard(onOpenChange));

    act(() => result.current.handleOpenChange(false));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.isConfirmOpen).toBe(false);
  });

  it('asks for confirmation when closing with unsaved changes', () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useUnsavedChangesGuard(onOpenChange));

    act(() => result.current.handleDirtyChange(true));
    act(() => result.current.handleOpenChange(false));

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(result.current.isConfirmOpen).toBe(true);
  });

  it('keeps the editor open when the user chooses to keep editing', () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useUnsavedChangesGuard(onOpenChange));

    act(() => result.current.handleDirtyChange(true));
    act(() => result.current.handleOpenChange(false));
    act(() => result.current.handleKeepEditing());

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(result.current.isConfirmOpen).toBe(false);
  });

  it('closes when the user discards the changes', () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useUnsavedChangesGuard(onOpenChange));

    act(() => result.current.handleDirtyChange(true));
    act(() => result.current.handleOpenChange(false));
    act(() => result.current.handleDiscard());

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.isConfirmOpen).toBe(false);
  });

  it('closes without confirmation after a successful save', () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useUnsavedChangesGuard(onOpenChange));

    act(() => result.current.handleDirtyChange(true));
    act(() => result.current.handleSaved());

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.isConfirmOpen).toBe(false);
  });
});
