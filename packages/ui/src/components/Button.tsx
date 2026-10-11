import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary';

const base =
  'inline-flex min-h-(--lg-space-touch) min-w-(--lg-space-touch) items-center justify-center rounded-(--lg-radius) border-2 px-5 py-2 font-bold';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent border-button-border',
  secondary: 'bg-surface text-fg border-border-strong',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = 'primary', type = 'button', className, ...rest }: ButtonProps) {
  const classes = [base, variants[variant], className].filter(Boolean).join(' ');
  return <button type={type} className={classes} {...rest} />;
}
