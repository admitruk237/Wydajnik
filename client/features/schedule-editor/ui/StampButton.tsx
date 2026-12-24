import { Button } from '@/shared/ui/button';

interface Props {
  label: string;
  isActive: boolean;
  onClick: () => void;
}

export function StampButton({ label, isActive, onClick }: Props) {
  return (
    <Button
      type="button"
      size="segment"
      variant={isActive ? 'default' : 'outline'}
      aria-pressed={isActive}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}
