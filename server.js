import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import express from 'express'

dotenv.config()

const app = express()
const port = Number(process.env.PORT || 3000)
const projectDirectory = path.dirname(fileURLToPath(import.meta.url))

app.use(express.json({ limit: '100kb' }))
app.use(express.static(projectDirectory))

app.get('/api/health', (_req, res) => res.json({ ok: true }))

app.post('/api/orders', async (req, res) => {
  const { orderNumber, items, total, currency, createdAt } = req.body
  if (!orderNumber || !Array.isArray(items) || !items.length || !Number.isFinite(Number(total))) {
    return res.status(400).json({ error: 'Order details are incomplete.' })
  }
  if (!process.env.WDC_API_KEY) {
    return res.status(500).json({ error: 'TKC webhook integration is not configured yet.' })
  }

  try {
    const response = await fetch(process.env.WDC_API_URL || 'https://webhookly.hostless.app/api/ingest/events', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${process.env.WDC_API_KEY}`,
        'webhookly-timestamp': new Date().toISOString(),
      },
      body: JSON.stringify({
        eventType: 'order.created',
        idempotencyKey: crypto.randomUUID(),
        payload: {
          orderNumber,
          items,
          total: Number(total),
          currency: currency || 'NGN',
          createdAt: createdAt || new Date().toISOString(),
        },
      }),
    })
    if (!response.ok) {
      console.error('Webhookly rejected the event:', response.status, await response.text())
      return res.status(502).json({ error: 'Your order was prepared, but Webhookly could not record the event.' })
    }
    res.status(201).json({ recorded: true })
  } catch (error) {
    console.error('Unable to reach Webhookly:', error.message)
    res.status(502).json({ error: 'Your order was prepared, but Webhookly is temporarily unavailable.' })
  }
})

app.listen(port, () => console.log(`TKC Foods is running at http://localhost:${port}`))
