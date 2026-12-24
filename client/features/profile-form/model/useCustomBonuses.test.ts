import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { mockOf } from '@/testing/mockOf';
import { useCustomBonuses } from './useCustomBonuses';
import * as contractSettingsApi from '@/entities/contract-settings';

vi.mock('@/entities/contract-settings', async () => {
  const actual = await vi.importActual<typeof contractSettingsApi>('@/entities/contract-settings');
  return {
    ...actual,
    useContractSettingsQuery: vi.fn(),
    useCreateCustomBonusMutation: vi.fn(),
    useDeleteCustomBonusMutation: vi.fn(),
  };
});

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useCustomBonuses', () => {
  beforeEach(() => {
    vi.mocked(contractSettingsApi.useContractSettingsQuery).mockReturnValue(
      mockOf({
        data: { customBonuses: [{ id: 'b1', name: 'Holiday', amount: 200 }] },
      })
    );
  });

  it('exposes the current list of bonuses', () => {
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
        isPending: false,
      })
    );
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
        isPending: false,
      })
    );

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });
    expect(result.current.bonuses).toEqual([{ id: 'b1', name: 'Holiday', amount: 200 }]);
  });

  it('calls the create mutation with a trimmed name and numeric amount', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync,
        isPending: false,
      })
    );
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
        isPending: false,
      })
    );

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });
    await act(async () => {
      await result.current.addBonus('  Christmas bonus  ', 300);
    });

    expect(mutateAsync).toHaveBeenCalledWith({ name: 'Christmas bonus', amount: 300 });
  });

  it('propagates a rejection from the create mutation', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(new Error('network error'));
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync,
        isPending: false,
      })
    );
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
        isPending: false,
      })
    );

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });

    await expect(
      act(async () => {
        await result.current.addBonus('Christmas bonus', 300);
      })
    ).rejects.toThrow('network error');
  });

  it('calls the delete mutation with the bonus id', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
        isPending: false,
      })
    );
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync,
        isPending: false,
      })
    );

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });
    await act(async () => {
      await result.current.removeBonus('b1');
    });

    expect(mutateAsync).toHaveBeenCalledWith('b1');
  });

  it('propagates a rejection from the delete mutation', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(new Error('network error'));
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
        isPending: false,
      })
    );
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync,
        isPending: false,
      })
    );

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });

    await expect(
      act(async () => {
        await result.current.removeBonus('b1');
      })
    ).rejects.toThrow('network error');
  });

  it('exposes isAdding and isDeleting pending flags', () => {
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
        isPending: true,
      })
    );
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
        isPending: true,
      })
    );

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });

    expect(result.current.isAdding).toBe(true);
    expect(result.current.isDeleting).toBe(true);
  });
});
