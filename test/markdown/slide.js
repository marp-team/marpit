import { createDocument } from 'domino'
import MarkdownIt from 'markdown-it'
import { slide } from '../../src/markdown/slide'

describe('Marpit slide plugin', () => {
  const md = (...args) => {
    const instance = new MarkdownIt('commonmark')
    instance.marpit = {}

    return instance.use(slide, ...args)
  }
  const multiMd = '# foo\n\n---\n\n## bar'

  context('with default options', () => {
    const markdown = md()

    it('renders <section> tag with number anchor', () => {
      // Empty content
      const doc = createDocument(markdown.render(''))
      expect(doc.querySelectorAll('section[id="1"]')).toHaveLength(1)

      // Multi page
      const multiDoc = createDocument(markdown.render(multiMd))
      expect(multiDoc.querySelectorAll('section')).toHaveLength(2)
      expect(multiDoc.querySelector('section[id="1"] > h1').textContent).toBe(
        'foo',
      )
      expect(multiDoc.querySelector('section[id="2"] > h2').textContent).toBe(
        'bar',
      )
    })

    it('maps corresponded line of slide', () => {
      const [open] = markdown.parse('')
      expect(open.map).toStrictEqual([0, 1])

      const [first, second] = markdown
        .parse(multiMd)
        .filter((t) => t.type === 'marpit_slide_open')

      expect(first.map).toStrictEqual([0, 1])
      expect(second.map).toStrictEqual([2, 3])
    })

    it('ignores in #renderInline', () => {
      const doc = createDocument(md().renderInline(''))
      expect(doc.querySelectorAll('section')).toHaveLength(0)
    })

    it('does not parse rulers that have in children of contents', () => {
      const listDoc = createDocument(markdown.render('* ---'))
      expect(listDoc.querySelectorAll('section')).toHaveLength(1)

      const quoteDoc = createDocument(markdown.render('> ---'))
      expect(quoteDoc.querySelectorAll('section')).toHaveLength(1)
    })
  })

  context('with attributes option', () => {
    const markdown = md({ attributes: { class: 'page', tabindex: -1 } })

    it('renders <section> tag with specified attributes', () => {
      const doc = createDocument(markdown.render(''))
      expect(
        doc.querySelectorAll('section.page[id="1"][tabindex="-1"]'),
      ).toHaveLength(1)

      const multiDoc = createDocument(markdown.render(multiMd))
      expect(
        multiDoc.querySelector('section.page[id="1"][tabindex="-1"] > h1')
          .textContent,
      ).toBe('foo')
      expect(
        multiDoc.querySelector('section.page[id="2"][tabindex="-1"] > h2')
          .textContent,
      ).toBe('bar')
    })
  })

  context('with anchor option', () => {
    context('with false', () => {
      const markdown = md({ anchor: false })

      it('renders <section> tag without id attribute', () => {
        const doc = createDocument(markdown.render(''))
        expect(doc.querySelectorAll('section:not([id])')).toHaveLength(1)
      })
    })

    context('with function', () => {
      const markdown = (func) => md({ anchor: func })

      it('renders <section> tag with id provided by custom function', () => {
        const doc = createDocument(markdown((i) => `page${i + 1}`).render(''))
        expect(doc.querySelectorAll('section#page1')).toHaveLength(1)

        const multiDoc = createDocument(
          markdown((i) => (i + 1) * 2).render(multiMd),
        )
        expect(multiDoc.querySelector('section[id="2"] > h1').textContent).toBe(
          'foo',
        )
        expect(multiDoc.querySelector('section[id="4"] > h2').textContent).toBe(
          'bar',
        )
      })
    })
  })
})
