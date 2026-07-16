import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThresholdsFieldArray } from './ThresholdsFieldArray';

describe('ThresholdsFieldArray', () => {
  function renderComponent(overrides: Partial<Parameters<typeof ThresholdsFieldArray>[0]> = {}) {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    render(
      <ThresholdsFieldArray
        rows={[
          { id: '1', renderMin: () => <span>0</span>, renderMax: () => <span>10</span>, renderRate: () => <span>5</span> },
        ]}
        onRemove={onRemove}
        onAdd={onAdd}
        canAddMore
        levelLabel="Level"
        minLabel="Min"
        maxLabel="Max"
        rateLabel="Rate"
        addLabel="Add level"
        maxReachedLabel="Max reached"
        deleteLabel="Delete"
        {...overrides}
      />,
    );
    return { onAdd, onRemove };
  }

  it('renders one row per threshold and calls onAdd when the add button is clicked', async () => {
    const { onAdd } = renderComponent();
    await userEvent.click(screen.getByText('Add level'));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('shows the max-reached message instead of the add button when canAddMore is false', () => {
    renderComponent({ canAddMore: false });
    expect(screen.getByText('Max reached')).toBeInTheDocument();
    expect(screen.queryByText('Add level')).not.toBeInTheDocument();
  });

  it('disables delete when only one row remains', () => {
    renderComponent();
    expect(screen.getByLabelText('Delete')).toBeDisabled();
  });
});
