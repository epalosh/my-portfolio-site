#!/usr/bin/env node
// Link checker for the archive project. Zero dependencies; Node 18+.
//
// Scans every .html and .css file under archive/public and checks each URL
// reference: href, src, srcset, poster, <object data>, <link>, inline style
// attributes, <style> blocks and CSS url()/@import. Relative URLs resolve
// against the file's own URL or its <base href>.
//
// Every internal reference must land on something this static project
// serves, matched case-sensitively (Vercel's filesystem is, macOS's isn't):
//   - a file, or a directory that has an index.html (the host serves both
//     /dir and /dir/ from it; there is no cleanUrls, so /page does NOT serve
//     page.html),
//   - or one of the live site's own pages (LIVE_SITE_PAGES), which the main
//     ethanpalosh.com project serves.
// Ignored: http(s), protocol-relative, mailto:, tel:, data:, javascript: and
// pure #fragment references. Any other scheme is reported.
//
// It also fails when a directory index.html uses relative URLs without a
// <base href>: those break when the page is opened at the slashless URL.
// Finally it runs `frame.mjs --check` so stale archive frames fail the build.
//
// Usage: node scripts/check-links.mjs        exit 1 on any problem

import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { runFrame } from './frame.mjs'

const ARCHIVE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC_DIR = path.join(ARCHIVE_DIR, 'public')
const ORIGIN = 'https://archive.invalid'

// Root-relative paths that are pages of the live site (served by the main
// ethanpalosh.com project, not this one). Keep this list short and explicit.
const LIVE_SITE_PAGES = new Set(['/'])

const IGNORED_SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:', 'data:', 'javascript:'])

// References that were already broken on the live site when the archives
// moved here (December 2026) and are kept as frozen. Keyed by file, exact
// attribute value. The check fails if an entry stops matching a broken
// reference, so this list cannot silently rot. Never add entries for pages
// you are freezing now: fix those instead.
const KNOWN_BROKEN = {
  // v2.0 shipped a <link rel="manifest"> to a file it never had.
  'archive/v2.0/index.html': ['./manifest.json'],
  // Template (Leno) leftovers: these files only exist under images/Archive/.
  'archive/detailer/privacy-policy.html': ['images/favicon.png', 'images/logo.svg'],
  'archive/detailer/terms-conditions.html': ['images/favicon.png', 'images/logo.svg'],
  // Pre-v1.0 pages left in v1.0's own archive/ folder. Nothing links to them
  // and they were written for a different directory layout.
  'archive/v1.0/archive/ComingSoon.html': ['sharedStyle.css'],
  'archive/v1.0/archive/FormulaSAE.html': [
    'sharedStyle.css',
    'FINALPROJ.html',
    'img/formulaSAE/teamAroungCar.jpeg',
    'img/formulaSAE/frontWing.jpeg',
    'img/formulaSAE/frame.jpeg',
    'img/formulaSAE/rawWires.jpg',
    'img/formulaSAE/onboard.jpg',
    'img/formulaSAE/flyby.jpeg',
  ],
  'archive/v1.0/archive/Research.html': [
    'sharedStyle.css',
    'FINALPROJ.html',
    'img/research/team.jpeg',
    'img/research/maps.jpg',
  ],
  'archive/v1.0/archive/Robotics.html': [
    'sharedStyle.css',
    'FINALPROJ.html',
    'img/robotics/2023.jpeg',
    'img/robotics/robot.JPG',
    'img/robotics/working.JPG',
    'img/robotics/2022.jpeg',
    'img/robotics/comp.JPG',
    'img/robotics/awards.JPG',
  ],
}

// Elements whose attributes hold URLs we check.
const URL_ATTRIBUTES = {
  a: ['href'],
  area: ['href'],
  link: ['href'],
  base: [],
  img: ['src', 'srcset'],
  source: ['src', 'srcset'],
  script: ['src'],
  iframe: ['src'],
  embed: ['src'],
  audio: ['src'],
  video: ['src', 'poster'],
  track: ['src'],
  input: ['src'],
  object: ['data'],
  image: ['href', 'xlink:href'],
  use: ['href', 'xlink:href'],
}
const RAW_TEXT_ELEMENTS = new Set(['script', 'style', 'textarea', 'title'])

// ---------------------------------------------------------------------------
// Filesystem index (exact case)

async function indexPublicDir() {
  const files = new Set()
  const dirs = new Set(['/'])
  async function walk(dir, urlPath) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const childUrl = `${urlPath}${entry.name}`
      if (entry.isDirectory()) {
        dirs.add(`${childUrl}/`)
        await walk(path.join(dir, entry.name), `${childUrl}/`)
      } else if (entry.isFile()) {
        files.add(childUrl)
      }
    }
  }
  await walk(PUBLIC_DIR, '/')
  return { files, dirs }
}

function isServed(index, pathname) {
  if (pathname.endsWith('/')) return index.files.has(`${pathname}index.html`)
  return index.files.has(pathname) || index.files.has(`${pathname}/index.html`)
}

// ---------------------------------------------------------------------------
// HTML scanning

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
    if (body[0] === '#') {
      const code = body[1].toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : match
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match
  })
}

// Parses the attributes of the start tag beginning at `at` (the "<").
// Returns { name, attrs: [{name, value, index}], end } or null.
function readStartTag(html, at) {
  const nameMatch = /^<([a-zA-Z][\w:-]*)/.exec(html.slice(at, at + 64))
  if (!nameMatch) return null
  const attrs = []
  let i = at + nameMatch[0].length
  const length = html.length
  while (i < length) {
    while (i < length && /\s|\//.test(html[i])) i += 1
    if (html[i] === '>') return { name: nameMatch[1].toLowerCase(), attrs, end: i + 1 }
    const attrStart = i
    while (i < length && !/[\s=>/]/.test(html[i])) i += 1
    const attrName = html.slice(attrStart, i).toLowerCase()
    while (i < length && /\s/.test(html[i])) i += 1
    let value = ''
    let valueIndex = i
    if (html[i] === '=') {
      i += 1
      while (i < length && /\s/.test(html[i])) i += 1
      const quote = html[i]
      if (quote === '"' || quote === "'") {
        const close = html.indexOf(quote, i + 1)
        if (close === -1) return null
        valueIndex = i + 1
        value = html.slice(i + 1, close)
        i = close + 1
      } else {
        valueIndex = i
        while (i < length && !/[\s>]/.test(html[i])) i += 1
        value = html.slice(valueIndex, i)
      }
    }
    if (attrName) attrs.push({ name: attrName, value: decodeEntities(value), index: valueIndex })
    if (i === attrStart) i += 1 // never stall on unexpected input
  }
  return null
}

// Yields start tags and <style> contents, skipping comments and the raw
// text of <script>/<textarea>/<title> (inline JS is not markup).
function* scanHtml(html) {
  let i = 0
  while (i < html.length) {
    const lt = html.indexOf('<', i)
    if (lt === -1) return
    if (html.startsWith('<!--', lt)) {
      const close = html.indexOf('-->', lt + 4)
      i = close === -1 ? html.length : close + 3
      continue
    }
    const tag = readStartTag(html, lt)
    if (!tag) {
      i = lt + 1
      continue
    }
    yield { kind: 'tag', tag, index: lt }
    i = tag.end
    if (RAW_TEXT_ELEMENTS.has(tag.name)) {
      const closeMatch = new RegExp(`</${tag.name}\\s*>`, 'i').exec(html.slice(i))
      const contentEnd = closeMatch ? i + closeMatch.index : html.length
      if (tag.name === 'style') yield { kind: 'style', css: html.slice(i, contentEnd), index: i }
      i = closeMatch ? contentEnd + closeMatch[0].length : html.length
    }
  }
}

// URLs of a srcset, following the HTML spec's candidate parsing: a URL runs
// to the next whitespace (trailing commas end the candidate), then any
// descriptors run to the next comma outside parentheses.
function parseSrcset(value) {
  const urls = []
  let i = 0
  while (i < value.length) {
    while (i < value.length && /[\s,]/.test(value[i])) i += 1
    const start = i
    while (i < value.length && !/\s/.test(value[i])) i += 1
    let url = value.slice(start, i)
    const endsCandidate = /,+$/.test(url)
    url = url.replace(/,+$/, '')
    if (url) urls.push(url)
    if (endsCandidate) continue
    let depth = 0
    while (i < value.length && !(value[i] === ',' && depth === 0)) {
      if (value[i] === '(') depth += 1
      else if (value[i] === ')') depth = Math.max(0, depth - 1)
      i += 1
    }
  }
  return urls
}

// ---------------------------------------------------------------------------
// CSS scanning

function* cssUrls(css, offset = 0) {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => ' '.repeat(comment.length))
  const urlPattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"\s]*))\s*\)/gi
  for (const match of stripped.matchAll(urlPattern)) {
    yield { value: match[1] ?? match[2] ?? match[3] ?? '', index: offset + match.index, label: 'url()' }
  }
  const importPattern = /@import\s+(?:"([^"]*)"|'([^']*)')/gi
  for (const match of stripped.matchAll(importPattern)) {
    yield { value: match[1] ?? match[2], index: offset + match.index, label: '@import' }
  }
}

// ---------------------------------------------------------------------------
// Reference checking

function lineOf(text, index) {
  let line = 1
  for (let i = 0; i < index && i < text.length; i += 1) if (text.charCodeAt(i) === 10) line += 1
  return line
}

function fileUrl(relPath) {
  // A directory index is addressed by its directory URL.
  const urlPath = `/${relPath}`.replace(/\/index\.html$/, '/')
  return new URL(urlPath, ORIGIN)
}

/** @returns {string|null} a problem description, or null if the reference is fine */
function checkReference(index, value, base) {
  const ref = value.trim()
  if (ref === '' || ref.startsWith('#')) return null
  if (ref.startsWith('//')) return null
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*:)/.exec(ref)
  if (scheme) {
    return IGNORED_SCHEMES.has(scheme[1].toLowerCase()) ? null : `unsupported URL scheme "${scheme[1]}"`
  }
  let resolved
  try {
    resolved = new URL(ref, base)
  } catch {
    return 'not a valid URL'
  }
  if (resolved.origin !== ORIGIN) return null
  let pathname
  try {
    pathname = decodeURIComponent(resolved.pathname)
  } catch {
    return `malformed percent-encoding in ${resolved.pathname}`
  }
  if (LIVE_SITE_PAGES.has(pathname)) return null
  if (!pathname.startsWith('/archive/')) {
    return `resolves to ${pathname}, which is outside /archive/ and not a known live-site page`
  }
  return isServed(index, pathname) ? null : `resolves to ${pathname}: nothing is served there`
}

function hasRelativeUrl(value) {
  const ref = value.trim()
  return ref !== '' && !ref.startsWith('#') && !ref.startsWith('/') && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(ref)
}

const knownBrokenHits = new Set()
const knownKey = (relPath, value) => `${relPath}\n${value}`

// Records a broken reference unless it is a listed pre-existing one.
function recordBroken(problems, relPath, value, message) {
  if (KNOWN_BROKEN[relPath]?.includes(value)) knownBrokenHits.add(knownKey(relPath, value))
  else problems.push(message)
}

async function checkHtmlFile(index, relPath, problems) {
  const html = await readFile(path.join(PUBLIC_DIR, relPath), 'utf8')
  const documentUrl = fileUrl(relPath)
  const report = (at, what, value, reason) =>
    recordBroken(problems, relPath, value, `${relPath}:${lineOf(html, at)}  ${what}="${value}"  ${reason}`)

  const events = [...scanHtml(html)]
  const baseTag = events.find((e) => e.kind === 'tag' && e.tag.name === 'base')
  const baseAttr = baseTag?.tag.attrs.find((a) => a.name === 'href')
  let base = documentUrl
  if (baseAttr) {
    const problem = checkReference(index, baseAttr.value, documentUrl)
    if (problem) report(baseAttr.index, '<base> href', baseAttr.value, problem)
    try {
      base = new URL(baseAttr.value, documentUrl)
    } catch {
      /* reported above */
    }
  }
  const isDirectoryIndex = relPath.endsWith('/index.html')
  let slashlessHazardReported = false

  const check = (at, what, value) => {
    const problem = checkReference(index, value, base)
    if (problem) report(at, what, value, problem)
    if (isDirectoryIndex && !baseAttr && !slashlessHazardReported && hasRelativeUrl(value)) {
      slashlessHazardReported = true
      report(at, what, value, 'relative URL in a directory index without <base href>: breaks at the slashless URL')
    }
  }

  for (const event of events) {
    if (event.kind === 'style') {
      for (const ref of cssUrls(event.css, event.index)) check(ref.index, `<style> ${ref.label}`, ref.value)
      continue
    }
    const { tag } = event
    const urlAttrs = URL_ATTRIBUTES[tag.name] ?? []
    for (const attr of tag.attrs) {
      if (attr.name === 'style') {
        for (const ref of cssUrls(attr.value)) check(attr.index, `<${tag.name}> style ${ref.label}`, ref.value)
      } else if (urlAttrs.includes(attr.name)) {
        if (attr.name === 'srcset') {
          for (const candidate of parseSrcset(attr.value)) check(attr.index, `<${tag.name}> srcset`, candidate)
        } else {
          check(attr.index, `<${tag.name}> ${attr.name}`, attr.value)
        }
      }
    }
  }
}

async function checkCssFile(index, relPath, problems) {
  const css = await readFile(path.join(PUBLIC_DIR, relPath), 'utf8')
  const base = new URL(`/${relPath}`, ORIGIN)
  for (const ref of cssUrls(css)) {
    const problem = checkReference(index, ref.value, base)
    if (problem) {
      recordBroken(problems, relPath, ref.value, `${relPath}:${lineOf(css, ref.index)}  ${ref.label}="${ref.value}"  ${problem}`)
    }
  }
}

async function main() {
  if (process.argv.length > 2) {
    console.error('usage: node scripts/check-links.mjs')
    process.exit(2)
  }
  const index = await indexPublicDir()
  const problems = []
  let htmlCount = 0
  let cssCount = 0
  for (const urlPath of [...index.files].sort()) {
    const relPath = urlPath.slice(1)
    if (relPath.endsWith('.html')) {
      htmlCount += 1
      await checkHtmlFile(index, relPath, problems)
    } else if (relPath.endsWith('.css')) {
      cssCount += 1
      await checkCssFile(index, relPath, problems)
    }
  }
  let knownCount = 0
  for (const [relPath, values] of Object.entries(KNOWN_BROKEN)) {
    for (const value of values) {
      knownCount += 1
      if (!knownBrokenHits.has(knownKey(relPath, value))) {
        problems.push(`${relPath}  "${value}" is listed in KNOWN_BROKEN but is no longer a broken reference there; remove the entry`)
      }
    }
  }
  for (const problem of problems) console.error(`✗ ${problem}`)

  const frame = await runFrame({ check: true })
  for (const problem of frame.problems) console.error(`✗ frame: ${problem}`)

  const total = problems.length + frame.problems.length
  console.log(
    `check-links: ${htmlCount} HTML and ${cssCount} CSS files, ${problems.length} problem(s) ` +
      `(${knownCount} known pre-existing broken reference(s) skipped); ` +
      `archive frame: ${frame.pages} page(s), ${frame.problems.length} problem(s)`,
  )
  if (total) process.exit(1)
}

main().catch((error) => {
  console.error(`check-links: ${error.stack ?? error}`)
  process.exit(1)
})
