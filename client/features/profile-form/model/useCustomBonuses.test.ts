import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { useCustomBonuses } from './useCustomBonuses';
import * as contractSettingsApi from '@/entities/contract-settings';

vi.mock('@/entities/contract-settings', async () => {
  const actual = await vi.importActual<typeof contractSettingsApi>(
    '@/entities/contract-settings',
  );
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
    vi.mocked(contractSettingsApi.useContractSettingsQuery).mockReturnValue({
      data: { customBonuses: [{ id: 'b1', name: 'Holiday', amount: 200 }] },
    } as any);
  });

  it('exposes the current list of bonuses', () => {
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue({
      mutate: vi.fn(),
    } as any);

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });
    expect(result.current.bonuses).toEqual([{ id: 'b1', name: 'Holiday', amount: 200 }]);
  });

  it('calls the create mutation with a trimmed name and numeric amount', () => {
    const mutate = vi.fn();
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue({
      mutate,
      isPending: false,
    } as any);
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue({
      mutate: vi.fn(),
    } as any);

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });
    act(() => result.current.addBonus('  Christmas bonus  ', 300));

    expect(mutate).toHaveBeenCalledWith({ name: 'Christmas bonus', amount: 300 });
  });

  it('calls the delete mutation with the bonus id', () => {
    const mutate = vi.fn();
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue({
      mutate,
    } as any);

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });
    act(() => result.current.removeBonus('b1'));

    expect(mutate).toHaveBeenCalledWith('b1');
  });
});
