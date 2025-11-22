import { type NextRequest, NextResponse } from "next/server"

const coinGeckoIdCache: Record<string, { id: string; name: string }> = {}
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

async function resolveCoinGecko(symbol: string) {
  const s = (symbol || "").toUpperCase()
  const staticMap: Record<string, { id: string; name: string }> = {
    BTC: { id: "bitcoin", name: "Bitcoin" },
    ETH: { id: "ethereum", name: "Ethereum" },
    SOL: { id: "solana", name: "Solana" },
    ADA: { id: "cardano", name: "Cardano" },
    XRP: { id: "ripple", name: "XRP" },
    BNB: { id: "binancecoin", name: "BNB" },
    DOGE: { id: "dogecoin", name: "Dogecoin" },
    DOT: { id: "polkadot", name: "Polkadot" },
    LINK: { id: "chainlink", name: "Chainlink" },
    MATIC: { id: "matic-network", name: "Polygon" },
    LTC: { id: "litecoin", name: "Litecoin" },
    AVAX: { id: "avalanche-2", name: "Avalanche" },
    TRX: { id: "tron", name: "TRON" },
    SHIB: { id: "shiba-inu", name: "Shiba Inu" },
    TON: { id: "toncoin", name: "Toncoin" },
    XLM: { id: "stellar", name: "Stellar" },
    APT: { id: "aptos", name: "Aptos" },
    SUI: { id: "sui", name: "Sui" },
    ARB: { id: "arbitrum", name: "Arbitrum" },
    OP: { id: "optimism", name: "Optimism" },
    PEPE: { id: "pepe", name: "Pepe" },
    THETA: { id: "theta-token", name: "Theta" },
    TFUEL: { id: "theta-fuel", name: "Theta Fuel" },
    BAT: { id: "basic-attention-token", name: "Basic Attention Token" },
    VET: { id: "vechain", name: "VeChain" },
  }
  if (staticMap[s]) return staticMap[s]
  if (coinGeckoIdCache[s]) return coinGeckoIdCache[s]

  try {
    const list = await getCoinList()
    const exact = list.filter((c) => (c.symbol || "").toUpperCase() === s)
    const pick = exact[0] || list.find((c) => (c.name || "").toUpperCase() === s) || null
    if (pick) {
      const result = { id: pick.id, name: pick.name }
      coinGeckoIdCache[s] = result
      return result
    }
  } catch {}

  const res = await fetchWithRetry(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(s)}`)
  const data = (await res.json()) as any
  const coins = (data?.coins || []) as any[]
  const exact = coins.filter((c) => (c.symbol || "").toUpperCase() === s)
  const pick = exact[0] || coins[0]
  const id = pick?.id || ""
  const name = pick?.name || ""
  const result = { id, name }
  coinGeckoIdCache[s] = result
  return result
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const symbol = (searchParams.get("symbol") || "").trim()
    if (!symbol) return NextResponse.json({ error: "Símbolo não informado" }, { status: 400 })

    const resolved = await resolveCoinGecko(symbol)
    if (!resolved.id) return NextResponse.json({ error: "Cripto não encontrada" }, { status: 404 })

    const priceUrl = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(resolved.id)}&vs_currencies=brl`
    const res = await fetchWithRetry(priceUrl)
    if (!res.ok) return NextResponse.json({ error: "Falha ao consultar preço" }, { status: 502 })
    const json = (await res.json()) as Record<string, { brl: number }>
    const price_brl = json[resolved.id]?.brl || 0

    return NextResponse.json({ symbol: symbol.toUpperCase(), id: resolved.id, name: resolved.name, price_brl })
  } catch {
    return NextResponse.json({ error: "Falha na consulta" }, { status: 500 })
  }
}