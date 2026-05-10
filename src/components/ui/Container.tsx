import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  className?: string;
};

export default function Container({ children, className = '' }: Props) {
  return (
    <div className={`mx-auto max-w-wrap px-4 sm:px-6 md:px-7 ${className}`.trim()}>
      {children}
    </div>
  );
}
