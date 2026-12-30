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
    })
  })
})
