import type { ReactNode } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';

interface Props {
  isDone: boolean;
  doneLabel: string;
  todoLabel: string;
  title: string;
  children: ReactNode;
}

export function FirstStepItem({ isDone, doneLabel, todoLabel, title, children }: Props) {
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex items-start gap-2.5">
        {isDone ? (
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
        ) : (
          <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <span className="sr-only">{isDone ? doneLabel : todoLabel}</span>
        <p className="text-sm">{title}</p>
      </div>
      <div className="pl-7 sm:pl-0">{children}</div>
    </li>
  );
}
