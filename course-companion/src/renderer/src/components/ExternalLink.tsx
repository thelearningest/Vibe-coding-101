import type { ComponentPropsWithoutRef } from 'react'

type ExternalLinkProps = Omit<
  ComponentPropsWithoutRef<'a'>,
  'aria-description' | 'rel' | 'target' | 'title'
>

const browserDescription = 'Mở trong trình duyệt'

export function ExternalLink({ children, ...props }: ExternalLinkProps) {
  return (
    <a {...props} target="_blank" rel="noopener noreferrer" title={browserDescription} aria-description={browserDescription}>
      {children}<span className="external-link-icon" aria-hidden="true">↗</span>
    </a>
  )
}
