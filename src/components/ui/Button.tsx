import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'default' | 'primary' | 'ghost';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: Variant;
};

const VARIANT_CLASS: Record<Variant, string> = {
  default: 'btn',
  primary: 'btn btn-primary',
  ghost: 'btn btn-ghost',
};

export default function Button({
  children,
  variant = 'default',
  type = 'button',
  className = '',
  ...rest
}: Props) {
  const cls = `${VARIANT_CLASS[variant]} ${className}`.trim();
  return (
    <button {...rest} type={type} className={cls}>
      {children}
    </button>
  );
}
