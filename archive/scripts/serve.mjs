#!/usr/bin/env node
// Local preview of the archive project that follows Vercel's routing order
// for vercel.json: redirects, then the filesystem, then rewrites (whose
// destination must exist, as with Vercel's `check: true`), else 404.
// Zero dependencies; supports the path patterns vercel.json uses here
// (literal segments, :name, :name+ and :name*).
//
// The filesystem phase matches files case-sensitively, like Vercel. By
// default a directory path, with or without a trailing slash, serves its
// index.html (Vercel's documented static behaviour with trailingSlash unset).
// Pass --no-dir-index to turn that off and prove the rewrites alone suffice.
//
// Usage: node scripts/serve.mjs [--port 4400] [--no-dir-index]

import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ARCHIVE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CONFIG_FILE = path.join(ARCHIVE_DIR, 'vercel.json')

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.pdf': 'application/pdf',
  '.php': 'application/x-httpd-php',
  '.mp4': 'video/mp4',
}

function parseArgs(argv) {
  const options = { port: 4400, dirIndex: true }
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--port') options.port = Number(argv[++i])
    else if (argv[i] === '--no-dir-index') options.dirIndex = false
    else throw new Error(`unknown argument ${argv[i]}`)
  }
  if (!Number.isInteger(options.port) || options.port <= 0) throw new Error('--port needs a number')
  return options
}

// vercel.json source pattern -> { regex, names }. Strict: a trailing slash is
// significant, as with Vercel when trailingSlash is unset.
function compileSource(source) {
  const names = []
  const segments = source.split('/').slice(1)
  let pattern = '^'
  for (const segment of segments) {
    const param = /^:(\w+)([+*]?)$/.exec(segment)
    if (!param) {
      if (segment.includes(':') || /[()*+?]/.test(segment)) throw new Error(`unsupported pattern segment "${segment}" in ${source}`)
      pattern += `/${segment.replace(/[.^$|[\]\\{}]/g, '\\$&')}`
      continue
    }
    names.push(param[1])
    if (param[2] === '+') pattern += '/((?:[^/]+?)(?:/(?:[^/]+?))*)'
    else if (param[2] === '*') pattern += '(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))?'
    else pattern += '/([^/]+?)'
  }
  return { regex: new RegExp(`${pattern}$`), names }
}

function applyDestination(destination, names, match) {
  let out = destination
  names.forEach((name, i) => {
    out = out.replace(new RegExp(`:${name}[+*]?(?!\\w)`, 'g'), match[i + 1] ?? '')
  })
  return out
}

async function indexFiles(root) {
  const files = new Set()
  async function walk(dir, urlPath) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) await walk(path.join(dir, entry.name), `${urlPath}${entry.name}/`)
      else if (entry.isFile()) files.add(`${urlPath}${entry.name}`)
    }
  }
  await walk(root, '/')
  return files
}

function lookup(files, pathname, dirIndex) {
  if (files.has(pathname)) return pathname
  if (!dirIndex) return null
  const index = pathname.endsWith('/') ? `${pathname}index.html` : `${pathname}/index.html`
  return files.has(index) ? index : null
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const config = JSON.parse(await readFile(CONFIG_FILE, 'utf8'))
  const publicDir = path.join(ARCHIVE_DIR, config.outputDirectory ?? 'public')
  if (config.cleanUrls || config.trailingSlash !== undefined) {
    throw new Error('serve.mjs does not emulate cleanUrls/trailingSlash; update it before using them')
  }
  const files = await indexFiles(publicDir)
  const redirects = (config.redirects ?? []).map((r) => ({ ...r, ...compileSource(r.source) }))
  const rewrites = (config.rewrites ?? []).map((r) => ({ ...r, ...compileSource(r.source) }))

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    let pathname
    try {
      pathname = decodeURIComponent(url.pathname)
    } catch {
      res.writeHead(400).end('bad request')
      return
    }
    const log = (status, note = '') => console.log(`${status} ${req.method} ${req.url}${note}`)

    for (const r of redirects) {
      const match = r.regex.exec(pathname)
      if (!match) continue
      const status = r.statusCode ?? (r.permanent === false ? 307 : 308)
      const location = applyDestination(r.destination, r.names, match)
      res.writeHead(status, { Location: location }).end()
      log(status, ` -> ${location}`)
      return
    }

    let file = lookup(files, pathname, options.dirIndex)
    if (!file) {
      for (const r of rewrites) {
        const match = r.regex.exec(pathname)
        if (!match) continue
        const target = applyDestination(r.destination, r.names, match)
        file = lookup(files, target, false)
        if (file) break
      }
    }
    if (!file || (req.method !== 'GET' && req.method !== 'HEAD')) {
      const status = file ? 405 : 404
      res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' }).end(status === 404 ? 'not found' : '')
      log(status)
      return
    }
    const fullPath = path.join(publicDir, ...file.split('/'))
    const { size } = await stat(fullPath)
    const type = CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': size })
    if (req.method === 'HEAD') res.end()
    else createReadStream(fullPath).pipe(res)
    log(200, file === pathname ? '' : ` (${file})`)
  })
  server.listen(options.port, '127.0.0.1', () => {
    console.log(`archive preview on http://127.0.0.1:${options.port}${options.dirIndex ? '' : ' (no directory index)'}`)
  })
}

main().catch((error) => {
  console.error(`serve.mjs: ${error.message}`)
  process.exit(1)
})
