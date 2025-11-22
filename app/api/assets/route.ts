import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { getUserIdFromSession } from "@/lib/auth"

let coinListCache: { ts: number; list: { id: string; symbol: string; name: string }[] } | null = null

async function fetchWithRetry(url: string, tries = 3, delayMs = 600) {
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

async function getCoinList() {
  const now = Date.now()
  if (coinListCache && now - coinListCache.ts < 24 * 60 * 60 * 1000) return coinListCache.list
  const res = await fetchWithRetry("https://api.coingecko.com/api/v3/coins/list?include_platform=false")
  const list = (await res.json()) as { id: string; symbol: string; name: string }[]
  coinListCache = { ts: now, list }
  return list
}

async function resolveCryptoPriceBRL(symbol: string) {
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
  let id = staticMap[s]
  if (!id) {
    try {
      const list = await getCoinList()
      const exact = list.filter((c) => (c.symbol || "").toUpperCase() === s)
      const pick = exact[0] || list.find((c) => (c.name || "").toUpperCase() === s) || null
      id = pick?.id || ""
    } catch {}
  }
  if (!id) {
    const resSearch = await fetchWithRetry(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(s)}`)
    const data = (await resSearch.json()) as any
    const coins = (data?.coins || []) as any[]
    const exact = coins.filter((c) => (c.symbol || "").toUpperCase() === s)
    const pick = exact[0] || coins[0]
    id = pick?.id || ""
  }
  if (!id) return { price_brl: 0 }
  const resPrice = await fetchWithRetry(
    `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=brl`,
  )
  if (!resPrice.ok) return { price_brl: 0 }
  const json = (await resPrice.json()) as Record<string, { brl: number }>
  return { price_brl: json[id]?.brl || 0 }
}

export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const db = getDb()
    const assets = db.prepare("SELECT * FROM assets WHERE user_id = ? ORDER BY name").all(userId)

    return NextResponse.json({ assets })
  } catch (error: any) {
    console.error("Erro ao buscar ativos:", error)
    return NextResponse.json({ error: "Erro ao buscar ativos" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { name, symbol, category, current_price, currency } = await request.json()

    if (!name || !symbol || !category || current_price === undefined) {
      return NextResponse.json({ error: "Dados obrigatórios faltando" }, { status: 400 })
    }

    const db = getDb()

    let priceToSave = current_price
    let currencyToSave = currency || "BRL"
    const cat = (category || "").toLowerCase()
    if ((!priceToSave || priceToSave <= 0) && (cat.includes("criptomo") || cat === "crypto")) {
      try {
        const { price_brl } = await resolveCryptoPriceBRL(symbol)
        if (price_brl > 0) {
          priceToSave = price_brl
          currencyToSave = "BRL"
        }
      } catch {}
    }
    const asset = db
      .prepare(
        "INSERT INTO assets (user_id, name, symbol, category, current_price, currency) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .run(userId, name, symbol, category, priceToSave, currencyToSave)

    return NextResponse.json(
      {
        message: "Ativo criado com sucesso",
        assetId: asset.lastInsertRowid,
      },
      { status: 201 },
    )
  } catch (error: any) {
    console.error("Erro ao criar ativo:", error)
    return NextResponse.json({ error: "Erro ao criar ativo" }, { status: 500 })
  }
}
