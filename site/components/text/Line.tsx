/* One line of text in its own mask: it rises out of the mask when the reveal layer marks it .in (data-r="line").
   Server-safe: the mask is in the markup from the first paint. */

import { createElement, type ElementType, type ReactNode } from 'react';

type Props = {
  as?: ElementType;
  className?: string;
  /* extra delay in seconds, added to the reveal's own stagger */
  d?: number;
  children: ReactNode;
} & Record<string, unknown>;

export function Line({ as = 'span', className, d, children, ...rest }: Props) {
  return createElement(
    as,
    { ...rest, className: className ? `${className} ln-m` : 'ln-m', 'data-r': 'line', 'data-d': d != null ? String(d) : undefined },
    <span className="ln-i">{children}</span>,
  );
}

/* a section's title: display size on the left margin, with its one-column hairline drawn once it has risen */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="shead">
      <Line as="h2" className="xl">{children}</Line>
    </div>
  );
}
