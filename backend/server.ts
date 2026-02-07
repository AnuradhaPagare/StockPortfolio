import express from "express"
import cors from "cors"

const app = express()

app.use(cors())
app.use(express.json())


// health check


app.get("/", (_req, res) => {
  res.json({ status: "backend running" })
})


// market route


app.post("/market", async (req, res) => {
  try {
    const symbols: string[] = req.body.symbols || []

    const out: Record<string, number | null> = {}

    for (const sym of symbols) {
      try {
        const url =
          `https://query1.finance.yahoo.com/v8/finance/chart/${sym}`

        const r = await fetch(url, {
          headers: {
            "User-Agent": "Mozilla/5.0"
          }
        })

        const data = await r.json()

        const price =
          data?.chart?.result?.[0]?.meta?.regularMarketPrice ?? null

        out[sym] = price

      } catch {
        out[sym] = null
      }
    }

    res.json({ cmp: out })

  } catch (err) {
    console.error("MARKET ERROR:", err)
    res.status(500).json({ cmp: {} })
  }
})

// -------------------

app.listen(4000, () => {
  console.log("✅ Backend running on port 4000")
})
