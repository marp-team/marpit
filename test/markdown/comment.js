import dedent from 'dedent'
import { createDocument, impl } from 'domino'
import MarkdownIt from 'markdown-it'
import { comment } from '../../src/markdown/comment'

describe('Marpit comment plugin', () => {
  const md = (mdOption = {}) => {
    const instance = new MarkdownIt('commonmark', mdOption)
    instance.marpit = { options: {} }

    return instance.use(comment)
  }

  const text = dedent`
    # foo
    <!-----comment!-->

    <!--
    supports
    multiline
    -->
    ## bar
    comment<!-- inline -->Test

    ### <!-- comment in header -->
  `

  const htmls = [true, false]

  htmls.forEach((html) => {
    context(`with html option as ${html}`, () => {
      const markdown = md({ html })
      const firstComment = (doc) =>
        doc.createTreeWalker(doc, impl.NodeFilter.SHOW_COMMENT).nextNode()

      it('extracts comment and stores to token meta', () => {
        const parsed = markdown.parse(text)
        const reducer = (arr, token) => {
          if (token.type === 'marpit_comment') return [...arr, token.content]
          if (token.type === 'inline')
            return [...arr, ...token.children.reduce(reducer, [])]

          return arr
        }

        const comments = parsed.reduce(reducer, [])

        expect(comments).toContain('comment!')
        expect(comments).toContain('supports\nmultiline')
        expect(comments).toContain('inline')
        expect(comments).toContain('comment in header')
      })

      it('strips comment in rendering', () => {
        const doc = createDocument(markdown.render(text))
        expect(firstComment(doc)).toBeNull()
        expect(doc.querySelectorAll('h1')).toHaveLength(1)
        expect(doc.querySelector('h1').textContent).toBe('foo')
        expect(doc.querySelectorAll('h2')).toHaveLength(1)
        expect(doc.querySelector('h2').textContent).toBe('bar')
        expect(doc.querySelector('h2 + p').textContent).toBe('commentTest')
        expect(doc.querySelectorAll('h3')).toHaveLength(1)
        expect(doc.querySelector('h3').textContent).toBe('')
      })

      const ignoreCases = {
        'inline code': '`<!-- code -->`',
        'code block': '\t<!-- code -->',
        fence: '```\n<!-- code -->\n```',
      }

      Object.keys(ignoreCases).forEach((elementType) => {
        context(`when ${elementType} has HTML comment`, () => {
          it('keeps HTML comment', () => {
            const doc = createDocument(
              markdown.render(ignoreCases[elementType]),
            )
            expect(firstComment(doc)).toBeNull()
            expect(doc.querySelector('code').textContent.trim()).toBe(
              '<!-- code -->',
            )
          })
        })
      })

      it('handles extra delimiter hyphens and preserves separated hyphens', () => {
        const [block] = markdown.parse('  <!----  -note-  ---->')
        expect(block.content).toBe('-note-')

        const [inline] = markdown.parseInline('x<!----note----><!---->y')
        expect(inline.children).toHaveLength(4)
        expect(inline.children[0].type).toBe('text')
        expect(inline.children[0].content).toBe('x')
        expect(inline.children[1].type).toBe('marpit_comment')
        expect(inline.children[1].content).toBe('note')
        expect(inline.children[2].type).toBe('marpit_comment')
        expect(inline.children[2].content).toBe('')
        expect(inline.children[3].type).toBe('text')
        expect(inline.children[3].content).toBe('y')
      })

      it('keeps unclosed block comments hidden with empty content', () => {
        const [block] = markdown.parse('<!-- unclosed')
        expect(block).toMatchObject({
          type: 'marpit_comment',
          hidden: true,
          content: '',
        })
      })

      it('leaves unclosed inline comments as text', () => {
        expect(markdown.renderInline('x<!-- one <!-- two')).toBe(
          'x&lt;!-- one &lt;!-- two',
        )
      })

      it('only consumes an inline comment at the current position', () => {
        expect(markdown.renderInline('x<! y<!-- note -->z')).toBe('x&lt;! yz')
      })

      it('parses large comment immediately', () => {
        const startTime = Date.now()
        markdown.parse(`<!--${' '.repeat(1000)}${'-'.repeat(2000)}>`)

        const processTime = Date.now() - startTime
        expect(processTime).toBeLessThan(500)
      })
    })
  })
})
