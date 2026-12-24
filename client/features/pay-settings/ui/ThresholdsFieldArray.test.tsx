import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm, useFieldArray, type FieldValues } from 'react-hook-form';
import { Form } from '@/shared/ui/form';
import { ThresholdsFieldArray } from './ThresholdsFieldArray';

interface TestFormValues extends FieldValues {
  thresholds: { minValue: string; maxValue: string; rate: string }[];
}

interface HarnessProps {
  thresholdCount?: number;
  onAdd: () => void;
  onRemove: (index: number) => void;
  canAddMore?: boolean;
}

function Harness({ thresholdCount = 1, onAdd, onRemove, canAddMore = true }: HarnessProps) {
  const form = useForm<TestFormValues>({
    defaultValues: {
      thresholds: Array.from({ length: thresholdCount }, (_, i) => ({
        minValue: String(i * 10),
        maxValue: String(i * 10 + 10),
        rate: String(i + 1),
      })),
    },
  });
  const { fields } = useFieldArray({ control: form.control, name: 'thresholds' });

  return (
    <Form {...form}>
      <ThresholdsFieldArray
        control={form.control}
        name="thresholds"
        fields={fields}
        onRemove={onRemove}
        onAdd={onAdd}
        canAddMore={canAddMore}
        labels={{
          level: 'Level',
          min: 'Min',
          max: 'Max',
          rate: 'Rate',
          add: 'Add level',
          maxReached: 'Max reached',
          remove: 'Delete',
        }}
      />
    </Form>
  );
}

describe('ThresholdsFieldArray', () => {
  function renderComponent(overrides: Partial<HarnessProps> = {}) {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    render(<Harness onAdd={onAdd} onRemove={onRemove} {...overrides} />);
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

  it('enables delete and calls onRemove with the row index once more than one row remains', async () => {
    const { onRemove } = renderComponent({ thresholdCount: 2 });
    const deleteButtons = screen.getAllByLabelText('Delete');
    expect(deleteButtons[0]).toBeEnabled();
    await userEvent.click(deleteButtons[1]);
    expect(onRemove).toHaveBeenCalledWith(1);
  });
});
