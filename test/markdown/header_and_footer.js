import { createDocument } from 'domino'
import MarkdownIt from 'markdown-it'
import { comment } from '../../src/markdown/comment'
import applyDirectives from '../../src/markdown/directives/apply'
import parseDirectives from '../../src/markdown/directives/parse'
import { headerAndFooter } from '../../src/markdown/header_and_footer'
import { slide } from '../../src/markdown/slide'

describe('Marpit header and footer plugin', () => {
  const themeSet = new Map()
  themeSet.set('test_theme', true)

  const marpitStub = (props = {}) => ({
    themeSet,
    customDirectives: { global: {}, local: {} },
    lastGlobalDirectives: {},
    options: {},
    ...props,
  })

  const md = (marpitInstance = marpitStub()) => {
    const instance = new MarkdownIt('commonmark')
    instance.marpit = marpitInstance

    return instance
      .use(comment)
      .use(slide)
      .use(parseDirectives)
      .use(applyDirectives)
      .use(headerAndFooter)
  }

  describe('Header local directive', () => {
    const markdown = (header) =>
      `<!-- header: "${header}" -->\n# Page 1\n\n---\n\n# Page 2`

    it('appends <header> element to each slide', () => {
      const doc = createDocument(md().render(markdown('text')))

      for (const section of Array.from(doc.querySelectorAll('section'))) {
        const firstChild = section.firstElementChild

        expect(firstChild.localName).toBe('header')
        expect(firstChild.innerHTML).toBe('text')
      }
    })

    it('renders tags when it includes inline markdown syntax', () => {
      const mdText = '**bold** _italic_ ![image](https://example.com/image.jpg)'
      const doc = createDocument(md().render(markdown(mdText)))

      for (const section of Array.from(doc.querySelectorAll('section'))) {
        const header = section.firstElementChild

        const img = header.querySelectorAll('img')

        expect(header.querySelectorAll('strong')).toHaveLength(1)
        expect(header.querySelectorAll('em')).toHaveLength(1)
        expect(img).toHaveLength(1)
        expect(img[0].getAttribute('src')).toBe('https://example.com/image.jpg')
      }
    })

    it('ignores invalid directives like defined as object', () => {
      const doc = createDocument(md().render('<!-- header: ["test"] -->'))
      expect(doc.querySelectorAll('header')).toHaveLength(0)
    })
  })

  describe('Footer local directive', () => {
    const markdown = (footer) =>
      `<!-- footer: "${footer}" -->\n# Page 1\n\n---\n\n# Page 2`

    it('prepends <footer> element to each slide', () => {
      const doc = createDocument(md().render(markdown('text')))

      for (const section of Array.from(doc.querySelectorAll('section'))) {
        const lastChild = section.lastElementChild

        expect(lastChild.localName).toBe('footer')
        expect(lastChild.innerHTML).toBe('text')
      }
    })

    it('renders tags when it includes inline markdown syntax', () => {
      const mdText = '**bold** _italic_ ![image](https://example.com/image.jpg)'
      const doc = createDocument(md().render(markdown(mdText)))

      for (const section of Array.from(doc.querySelectorAll('section'))) {
        const footer = section.lastElementChild

        const img = footer.querySelectorAll('img')

        expect(footer.querySelectorAll('strong')).toHaveLength(1)
        expect(footer.querySelectorAll('em')).toHaveLength(1)
        expect(img).toHaveLength(1)
        expect(img[0].getAttribute('src')).toBe('https://example.com/image.jpg')
      }
    })

    it('ignores invalid directives like defined as object', () => {
      const doc = createDocument(md().render('<!-- footer: ["test"] -->'))
      expect(doc.querySelectorAll('footer')).toHaveLength(0)
    })
  })
})
