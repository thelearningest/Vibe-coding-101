import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ExternalLink } from './ExternalLink'

export function TeacherMarkdown({ content }: { content: string }) {
  return (
    <div className="teacher-markdown">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            return URL.parse(href ?? '')?.protocol === 'https:'
              ? <ExternalLink href={href}>{children}</ExternalLink>
              : <span>{children}</span>
          },
          // Replies must not fetch remote images automatically.
          img: ({ alt }) => <span>{alt}</span>,
          pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
          table: ({ children }) => (
            <div className="teacher-markdown-table" role="region" aria-label="Bảng trong phản hồi của Triết" tabIndex={0}>
              <table>{children}</table>
            </div>
          )
        }}
      >
        {content}
      </Markdown>
    </div>
  )
}
