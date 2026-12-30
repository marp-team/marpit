import { createDocument } from 'domino'
import MarkdownIt from 'markdown-it'
import { Element } from '../../src/index'
import { slide } from '../../src/markdown/slide'
import { slideContainer } from '../../src/markdown/slide_container'

describe('Marpit slide container plugin', () => {
  const md = (containers) => {
    const instance = new MarkdownIt('commonmark')
    instance.marpit = { options: { slideContainer: containers } }

    return instance.use(slide).use(slideContainer)
  }

  context('with empty', () => {
    it('has no effect on rendered HTML', () => {
      const undefinedDoc = createDocument(md().render('test'))
      expect(undefinedDoc.querySelector('body > section > p').textContent).toBe(
        'test',
      )

      const emptyArrayDoc = createDocument(md([]).render('test'))
      expect(
        emptyArrayDoc.querySelector('body > section > p').textContent,
      ).toBe('test')
    })
  })

  context('with single element', () => {
    const elm = new Element('div', { class: 'wrapper' })

    it('wraps each sections by specified element', () => {
      const doc = createDocument(md([elm]).render('test'))
      expect(
        doc.querySelector('body > div.wrapper > section > p').textContent,
      ).toBe('test')

      const multiDoc = createDocument(md([elm]).render('foo\n\n---\n\nbar'))
      expect(
        multiDoc.querySelectorAll('body > div.wrapper > section > p'),
      ).toHaveLength(2)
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

    it('wraps each sections HTML by each elements', () => {
      const doc = createDocument(markdown.render('foo\n\n---\n\nbar'))
      expect(
        doc.querySelectorAll('body > div#one > span#two > section > p'),
      ).toHaveLength(2)
    })
  })
})
