const fs = require('fs')
const path = require('path')
const { promisify } = require('util')
const autoprefixer = require('autoprefixer')
const cssnano = require('cssnano')
const postcss = require('postcss')
const sass = require('sass')

const from = path.join(__dirname, '../docsify.scss')
const to = path.join(__dirname, '../../docs/style/docsify.css')

module.exports = async () => {
  const compiled = await sass.compileAsync(from, { sourceMap: true })

  const { css } = await postcss([
    autoprefixer,
    cssnano({ disable: ['merge'] }),
  ]).process(compiled.css, {
    from,
    to,
    map: { prev: compiled.sourceMap, annotation: false, inline: false },
  })

  await promisify(fs.mkdir)(path.dirname(to), { recursive: true })
  await promisify(fs.writeFile)(to, css)
}
