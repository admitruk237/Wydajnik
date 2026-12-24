'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/shared/i18n/navigation';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';

const NAV_ITEMS = [
  { href: '/dashboard', labelKey: 'dashboard' },
  { href: '/profile', labelKey: 'profile' },
] as const;

interface Props {
  className?: string;
  onNavigate?: () => void;
}

export function NavLinks({ className, onNavigate }: Props) {
  const t = useTranslations('nav');
  const pathname = usePathname();

  return NAV_ITEMS.map(({ href, labelKey }) => (
    <Button
      key={href}
      asChild
      variant="ghost"
      className={cn(className, pathname === href && 'bg-accent text-accent-foreground')}
      onClick={onNavigate}
    >
      <Link href={href}>{t(labelKey)}</Link>
    </Button>
  ));
}
