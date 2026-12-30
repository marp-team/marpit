import { createDocument } from 'domino'
import MarkdownIt from 'markdown-it'
import { Element } from '../../src/index'
import { container } from '../../src/markdown/container'

describe('Marpit container plugin', () => {
  const md = (containers) => {
    const instance = new MarkdownIt('commonmark')
    instance.marpit = { options: { container: containers } }

    return instance.use(container)
  }

  context('with empty', () => {
    it('has no effect on rendered HTML', () => {
      const undefinedDoc = createDocument(md().render('test'))
      expect(undefinedDoc.querySelector('body > p').textContent).toBe('test')

      const emptyArrayDoc = createDocument(md([]).render('test'))
      expect(emptyArrayDoc.querySelector('body > p').textContent).toBe('test')
    })
  })

  context('with single element', () => {
    const elm = new Element('div', { class: 'wrapper' })
    const obj = { tag: 'span', id: 'wrapper' }

    it('wraps rendered HTML by specified element', () => {
      const elementDoc = createDocument(md([elm]).render('test'))
      expect(
        elementDoc.querySelector('body > div.wrapper > p').textContent,
      ).toBe('test')

      const objectDoc = createDocument(md([obj]).render('test'))
      expect(
        objectDoc.querySelector('body > span#wrapper > p').textContent,
      ).toBe('test')
    })

    it('ignores in #renderInline', () => {
      const doc = createDocument(md([elm]).renderInline(''))
      expect(doc.querySelectorAll('div.wrapper')).toHaveLength(0)
    })
  })

  context('with multiple elements', () => {
    const div = new Element('div', { id: 'one' })
    const span = new Element('span', { id: 'two' })
    const markdown = md([div, span])

    it('wraps rendered HTML by each elements', () => {
      const doc = createDocument(markdown.render('test'))
      expect(
        doc.querySelector('body > div#one > span#two > p').textContent,
      ).toBe('test')
    })
  })
})
