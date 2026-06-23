import fs from 'fs/promises'
import path from 'path'
import { config } from './config.js'

const ACCOUNTS_FILE = path.join(config.dataDir, 'accounts.json')

const defaultData = {
  accounts: [],
  processedIds: [],
}

async function ensureDataDir() {
  await fs.mkdir(config.dataDir, { recursive: true })
}

async function readData() {
  await ensureDataDir()
  try {
    const raw = await fs.readFile(ACCOUNTS_FILE, 'utf-8')
    return { ...defaultData, ...JSON.parse(raw) }
  } catch {
    return structuredClone(defaultData)
  }
}

async function writeData(data) {
  await ensureDataDir()
  await fs.writeFile(ACCOUNTS_FILE, JSON.stringify(data, null, 2), 'utf-8')
}

export async function getAccounts() {
  const data = await readData()
  return data.accounts.map(({ tokens, ...rest }) => rest)
}

export async function getAccount(type, provider) {
  const data = await readData()
  return data.accounts.find((a) => a.type === type && a.provider === provider)
}

export async function upsertAccount(account) {
  const data = await readData()
  const idx = data.accounts.findIndex(
    (a) => a.type === account.type && a.provider === account.provider
  )
  if (idx >= 0) {
    data.accounts[idx] = { ...data.accounts[idx], ...account, connectedAt: new Date().toISOString() }
  } else {
    data.accounts.push({ ...account, connectedAt: new Date().toISOString() })
  }
  await writeData(data)
  return data.accounts.find((a) => a.type === account.type && a.provider === account.provider)
}

export async function removeAccount(type, provider) {
  const data = await readData()
  data.accounts = data.accounts.filter((a) => !(a.type === type && a.provider === provider))
  await writeData(data)
}

export async function markProcessed(id) {
  const data = await readData()
  if (!data.processedIds.includes(id)) {
    data.processedIds.push(id)
    if (data.processedIds.length > 5000) {
      data.processedIds = data.processedIds.slice(-3000)
    }
    await writeData(data)
  }
}

export async function isProcessed(id) {
  const data = await readData()
  return data.processedIds.includes(id)
}
