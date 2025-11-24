#!/usr/bin/env node
// Safe wrapper for `prisma migrate deploy`.
// - If DATABASE_URL is not set, exits with code 0 (skips migrations).
// - If the host:port is unreachable, warns and exits 0 (skips migrations).
// - If reachable, runs `npx prisma migrate deploy` and forwards its exit code.

require('dotenv').config()
const { URL } = require('url')
const net = require('net')
const { execSync } = require('child_process')

const dbUrl = process.env.DATABASE_URL
if (!dbUrl) {
  console.warn('DATABASE_URL not set. Skipping prisma migrate deploy.')
  process.exit(0)
}

try {
  const url = new URL(dbUrl)
  const hostname = url.hostname
  const port = url.port || (url.protocol === 'postgres:' ? '5432' : '')

  if (!port) {
    console.log('No port detected in DATABASE_URL, proceeding to run prisma migrate deploy.')
    execSync('npx prisma migrate deploy', { stdio: 'inherit' })
    process.exit(0)
  }

  const timeout = 3000
  const socket = new net.Socket()
  let settled = false

  socket.setTimeout(timeout)

  socket.on('connect', () => {
    settled = true
    socket.destroy()
    console.log(`Database reachable at ${hostname}:${port}. Running prisma migrate deploy...`)
    try {
      execSync('npx prisma migrate deploy', { stdio: 'inherit' })
      process.exit(0)
    } catch (err) {
      console.error('prisma migrate deploy failed:', err && err.message ? err.message : err)
      process.exit(1)
    }
  })

  socket.on('timeout', () => {
    if (!settled) {
      console.warn(`Timeout connecting to ${hostname}:${port} — skipping prisma migrate deploy.`)
      socket.destroy()
      process.exit(0)
    }
  })

  socket.on('error', (err) => {
    if (!settled) {
      console.warn(`Cannot reach database at ${hostname}:${port}: ${err.message}. Skipping prisma migrate deploy.`)
      process.exit(0)
    }
  })

  socket.connect(parseInt(port, 10), hostname)
} catch (err) {
  console.warn('Error parsing DATABASE_URL or checking connection:', err && err.message ? err.message : err)
  console.warn('Skipping prisma migrate deploy.')
  process.exit(0)
}
