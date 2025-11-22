import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { getUserIdFromSession } from "@/lib/auth"

async function fetchWithRetry(url: string, tries = 2, delayMs = 500) {
  let lastErr: any
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { next: { revalidate: 0 }, headers: { "User-Agent": "sis-invest/1.0" } })
      if (res.ok) return res
    } catch (e) {
      lastErr = e
    }
    await new Promise((r) => setTimeout(r, delayMs))
  }
  if (lastErr) throw lastErr
  throw new Error("fetch-failed")
}

async function fetchCoinGeckoBRL(ids: string[]) {
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids.join(","))}&vs_currencies=brl`
  const res = await fetchWithRetry(url)
  return res.json() as Promise<Record<string, { brl: number }>>
}

const coinGeckoIdCache: Record<string, string> = {}

async function resolveCoinGeckoId(symbol: string) {
  const s = (symbol || "").toUpperCase()
  const staticMap: Record<string, string> = {
    BTC: "bitcoin",
    ETH: "ethereum",
    SOL: "solana",
    ADA: "cardano",
    XRP: "ripple",
    BNB: "binancecoin",
    DOGE: "dogecoin",
    DOT: "polkadot",
    LINK: "chainlink",
    MATIC: "matic-network",
    LTC: "litecoin",
    AVAX: "avalanche-2",
    TRX: "tron",
    SHIB: "shiba-inu",
    TON: "toncoin",
    XLM: "stellar",
    APT: "aptos",
    SUI: "sui",
    ARB: "arbitrum",
    OP: "optimism",
    PEPE: "pepe",
    THETA: "theta-token",
    TFUEL: "theta-fuel",
    BAT: "basic-attention-token",
    VET: "vechain",
  }
  if (staticMap[s]) return staticMap[s]
  if (coinGeckoIdCache[s]) return coinGeckoIdCache[s]
  const url = `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(s)}`
  const res = await fetch(url, { next: { revalidate: 0 } })
  if (!res.ok) return ""
  const data = (await res.json()) as any
  const coins = (data?.coins || []) as any[]
  const exact = coins.filter((c) => (c.symbol || "").toUpperCase() === s)
  const pick = exact[0] || coins[0]
  const id = pick?.id || ""
  if (id) coinGeckoIdCache[s] = id
  return id
}

async function fetchYahooQuotes(symbols: string[]) {
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(symbols.join(","))}`
  const res = await fetchWithRetry(url)
  return res.json() as Promise<{ quoteResponse: { result: any[] } }>
}

export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

    const db = getDb()
    const assets = db.prepare("SELECT id, name, symbol, category FROM assets WHERE user_id = ?").all(userId) as any[]

    const cryptoAssets = assets.filter((a) => {
      const c = (a.category || "").toLowerCase()
      return c.includes("criptomo") || c === "crypto"
    })
    const brStockAssets = assets.filter((a) => a.category.toLowerCase().includes("ação br"))
    const usStockAssets = assets.filter((a) => a.category.toLowerCase() === "ação")

    const updates: { id: number; price: number; currency: string }[] = []

    if (cryptoAssets.length) {
      try {
        const ids: string[] = []
        const idByAsset: Record<number, string> = {}
        for (const a of cryptoAssets) {
          const id = await resolveCoinGeckoId(a.symbol)
          if (id) {
            idByAsset[a.id] = id
            if (!ids.includes(id)) ids.push(id)
          }
        }
        if (ids.length) {
          const cg = await fetchCoinGeckoBRL(ids)
          for (const a of cryptoAssets) {
            const id = idByAsset[a.id]
            if (id && cg[id]?.brl) updates.push({ id: a.id, price: cg[id].brl, currency: "BRL" })
          }
        }
      } catch {}
    }

    let usdb: number | null = null
    const yahooSymbols: string[] = []
    yahooSymbols.push(...brStockAssets.map((a) => `${a.symbol}.SA`))
    if (usStockAssets.length) {
      yahooSymbols.push(...usStockAssets.map((a) => a.symbol))
      yahooSymbols.push("USDBRL=X")
    }

    if (yahooSymbols.length) {
      try {
        const yq = await fetchYahooQuotes(yahooSymbols)
        const results = yq.quoteResponse.result
        const mapBySymbol: Record<string, any> = {}
        for (const r of results) mapBySymbol[r.symbol] = r
        if (mapBySymbol["USDBRL=X"]) usdb = mapBySymbol["USDBRL=X"].regularMarketPrice || null

        for (const a of brStockAssets) {
          const s = `${a.symbol}.SA`
          const r = mapBySymbol[s]
          if (r && r.regularMarketPrice) updates.push({ id: a.id, price: r.regularMarketPrice, currency: r.currency || "BRL" })
        }

        for (const a of usStockAssets) {
          const r = mapBySymbol[a.symbol]
          if (r && r.regularMarketPrice) {
            const p = usdb ? r.regularMarketPrice * usdb : r.regularMarketPrice
            updates.push({ id: a.id, price: p, currency: "BRL" })
          }
        }
      } catch {}
    }

    const stmt = db.prepare("UPDATE assets SET current_price = ?, currency = ? WHERE id = ?")
    for (const u of updates) stmt.run(u.price, u.currency, u.id)

    const refreshed = db.prepare("SELECT * FROM assets WHERE user_id = ? ORDER BY name").all(userId)
    return NextResponse.json({ updated: updates.length, assets: refreshed })
  } catch (e: any) {
    return NextResponse.json({ error: "Falha ao sincronizar preços" }, { status: 500 })
  }
}