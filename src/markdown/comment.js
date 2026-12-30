/** @module */
import marpitPlugin from '../plugin'
import { yaml } from './directives/yaml'

const opening = '<!--'
const closing = '-->'

function commentContent(src, start, end) {
  while (start < end && src[start] === '-') start += 1
  while (end > start && src[end - 1] === '-') end -= 1

  return src.slice(start, end).trim()
}

const magicCommentMatchers = [
  // Prettier
  /^prettier-ignore(-(start|end))?$/,

  // markdownlint
  /^markdownlint-((disable|enable).*|capture|restore)$/,

  // remark-lint (remark-message-control)
  /^lint (disable|enable|ignore).*$/,
]

export function markAsParsed(token, kind) {
  token.meta = token.meta || {}
  token.meta.marpitCommentParsed = kind
}

/**
 * Marpit comment plugin.
 *
 * Parse HTML comment as token. Comments will strip regardless of html setting
 * provided by markdown-it.
 *
 * @function comment
 * @param {MarkdownIt} md markdown-it instance.
 */
function _comment(md) {
  const parse = (token, content) => {
    const parsed = yaml(content, !!md.marpit.options.looseYAML)

    token.meta = token.meta || {}
    token.meta.marpitParsedDirectives = parsed === false ? {} : parsed

    // Mark well-known magic comments as parsed comment
    for (const magicCommentMatcher of magicCommentMatchers) {
      if (magicCommentMatcher.test(content.trim())) {
        markAsParsed(token, 'well-known-magic-comment')
        break
      }
    }
  }

  md.block.ruler.before(
    'html_block',
    'marpit_comment',
    (state, startLine, endLine, silent) => {
      // Fast fail
      let pos = state.bMarks[startLine] + state.tShift[startLine]
      if (state.src.charCodeAt(pos) !== 0x3c) return false

      let max = state.eMarks[startLine]
      let line = state.src.slice(pos, max)

      // Match to opening element
      if (!line.startsWith(opening)) return false
      if (silent) return true

      // Parse ending element
      let nextLine = startLine + 1
      if (!line.includes(closing)) {
        while (nextLine < endLine) {
          if (state.sCount[nextLine] < state.blkIndent) break

          pos = state.bMarks[nextLine] + state.tShift[nextLine]
          max = state.eMarks[nextLine]
          line = state.src.slice(pos, max)
          nextLine += 1

          if (line.includes(closing)) break
        }
      }

      state.line = nextLine

      // Create token
      const token = state.push('marpit_comment', '', 0)
      token.map = [startLine, nextLine]
      token.markup = state.getLines(startLine, nextLine, state.blkIndent, true)
      token.hidden = true

      const start = token.markup.indexOf(opening) + opening.length
      const end = token.markup.indexOf(closing, start)
      token.content = end < 0 ? '' : commentContent(token.markup, start, end)
      parse(token, token.content)

      return true
    },
  )

  // Avoid rescanning the same suffix for subsequent unclosed inline comments
  const unclosedFrom = new WeakMap()

  md.inline.ruler.before(
    'html_inline',
    'marpit_inline_comment',
    (state, silent) => {
      const { pos, posMax, src } = state
      if (!src.startsWith(opening, pos)) return false

      const start = pos + opening.length
      if (start >= (unclosedFrom.get(state) ?? Infinity)) return false

      const end = src.indexOf(closing, start)
      if (end < 0) {
        unclosedFrom.set(state, start)
        return false
      }

      const next = end + closing.length
      if (next > posMax) return false

      if (!silent) {
        const token = state.push('marpit_comment', '', 0)

        token.hidden = true
        token.markup = src.slice(pos, next)
        token.content = commentContent(src, start, end)

        parse(token, token.content)
      }

      state.pos = next
      return true
    },
  )
}

export const comment = marpitPlugin(_comment)
export default comment
