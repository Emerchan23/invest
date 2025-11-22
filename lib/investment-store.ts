export interface Asset {
  id: string
  name: string
  symbol: string
  category: "crypto" | "tesouro" | "acao" | "fundo"
  exchange: string
  currency: "BRL" | "USD"
  current_price: number
}

export interface Transaction {
  id: string
  assetId: string
  type: "buy" | "sell"
  date: string
  quantity: number
  unitPrice: number
  totalValue: number
  fees: number
  currency: "BRL" | "USD"
  exchange: string
}

export interface Portfolio {
  assets: Asset[]
  transactions: Transaction[]
  exchangeRates: Record<string, number>
  cashBalanceBRL: number
}

const STORAGE_KEY = "investHub_portfolio"

let cachedPortfolio: Portfolio | null = null

function getDefaultPortfolio(): Portfolio {
  return {
    assets: [
      { id: "1", name: "Bitcoin", symbol: "BTC", category: "crypto", exchange: "Binance", currency: "USD", current_price: 45000 },
      { id: "2", name: "Ethereum", symbol: "ETH", category: "crypto", exchange: "Binance", currency: "USD", current_price: 2500 },
      {
        id: "3",
        name: "Tesouro Selic",
        symbol: "LTN",
        category: "tesouro",
        exchange: "Tesouro Direto",
        currency: "BRL",
        current_price: 1,
      },
    ],
    transactions: [
      {
        id: "1",
        assetId: "1",
        type: "buy",
        date: "2024-01-15",
        quantity: 0.5,
        unitPrice: 45000,
        totalValue: 22500,
        fees: 75,
        currency: "BRL",
        exchange: "Binance",
      },
      {
        id: "2",
        assetId: "2",
        type: "buy",
        date: "2024-02-01",
        quantity: 5,
        unitPrice: 3500,
        totalValue: 17500,
        fees: 58,
        currency: "BRL",
        exchange: "Binance",
      },
      {
        id: "3",
        assetId: "3",
        type: "buy",
        date: "2024-03-10",
        quantity: 1000,
        unitPrice: 1100,
        totalValue: 1100000,
        fees: 100,
        currency: "BRL",
        exchange: "Tesouro Direto",
      },
    ],
    exchangeRates: {
      USD: 5.15,
    },
  }
}

export async function loadPortfolio(): Promise<Portfolio> {
  try {
    const { fetchAssets, fetchOperations, fetchCash } = await import("@/lib/api-client")

    const [assetsRes, opsRes, cashRes] = await Promise.all([fetchAssets(), fetchOperations(), fetchCash()])

    const assets: Asset[] = (assetsRes.assets || []).map((a: any) => ({
      id: String(a.id),
      name: a.name,
      symbol: a.symbol,
      category: a.category,
      exchange: "",
      currency: a.currency || "BRL",
      current_price: Number(a.current_price) || 0,
    }))

    const normalizeType = (t: string) => {
      const v = (t || "").toLowerCase()
      if (v === "compra" || v === "buy") return "buy"
      if (v === "venda" || v === "sell") return "sell"
      return "buy"
    }

    const transactions: Transaction[] = (opsRes.operations || []).map((o: any) => ({
      id: String(o.id),
      assetId: String(o.asset_id),
      type: normalizeType(o.type),
      date: o.operation_date,
      quantity: o.quantity,
      unitPrice: o.unit_price,
      totalValue: o.total,
      fees: 0,
      currency: "BRL",
      exchange: o.broker,
    }))

    cachedPortfolio = {
      assets,
      transactions,
      exchangeRates: { USD: 5.15 },
      cashBalanceBRL: Number(cashRes?.balance_brl) || 0,
    }

    return cachedPortfolio
  } catch (err) {
    cachedPortfolio = { assets: [], transactions: [], exchangeRates: { USD: 5.15 }, cashBalanceBRL: 0 }
    return cachedPortfolio
  }
}

export function savePortfolio(_portfolio: Portfolio): void {}

export async function addAsset(asset: Asset): Promise<void> {
  await fetch("/api/assets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      name: asset.name,
      symbol: asset.symbol,
      category: asset.category,
      current_price: 0,
      currency: asset.currency,
    }),
  })
  cachedPortfolio = null
}

export async function addTransaction(transaction: Transaction): Promise<void> {
  await fetch("/api/operations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      asset_id: Number(transaction.assetId),
      type: transaction.type,
      quantity: transaction.quantity,
      unit_price: transaction.unitPrice,
      broker: transaction.exchange,
      operation_date: transaction.date,
      notes: "",
    }),
  })
  cachedPortfolio = null
}

export function updateExchangeRate(currency: string, rate: number): void {
  if (!cachedPortfolio) return
  cachedPortfolio.exchangeRates[currency] = rate
}

export function getAssetTransactions(assetId: string): Transaction[] {
  const portfolio =
    cachedPortfolio || { assets: [], transactions: [], exchangeRates: { USD: 5.15 } }
  return portfolio.transactions.filter((t) => t.assetId === assetId)
}

export function calculatePortfolioMetrics(portfolio: Portfolio) {
  let totalInvestedBRL = 0
  let totalCurrentValueBRL = 0
  let totalRealizedGainLossBRL = 0
  const assetMetrics: Record<
    string,
    {
      quantity: number
      averageCost: number
      totalCostBRL: number
      currentValueBRL: number
      gainLossBRL: number
      realizedGainLossBRL: number
      percentageChange: number
      asset: Asset
    }
  > = {}

    portfolio.assets.forEach((asset) => {
      const transactions = portfolio.transactions.filter((t) => t.assetId === asset.id)
      let quantity = 0
      let totalCostBRL = 0
      let realizedGainLossBRL = 0

    transactions.forEach((tx) => {
      const txValueBRL =
        asset.currency === "USD"
          ? (tx.totalValue + tx.fees) * (portfolio.exchangeRates["USD"] || 5)
          : tx.totalValue + tx.fees

      if (tx.type === "buy") {
        quantity += tx.quantity
        totalCostBRL += txValueBRL
      } else {
        const prevQty = quantity
        const avg = prevQty > 0 ? totalCostBRL / prevQty : 0
        const sellQty = Math.min(tx.quantity, prevQty)
        quantity = Math.max(prevQty - sellQty, 0)
        realizedGainLossBRL += txValueBRL - avg * sellQty
        totalCostBRL = Math.max(totalCostBRL - avg * sellQty, 0)
      }
    })

    if (quantity > 0 || realizedGainLossBRL !== 0) {
      const averageCost = quantity > 0 ? totalCostBRL / quantity : 0
      const priceBRL = asset.currency === "USD" ? asset.current_price * (portfolio.exchangeRates["USD"] || 5.15) : asset.current_price
      const currentValueBRL = quantity * priceBRL
      const gainLossBRL = currentValueBRL - totalCostBRL + realizedGainLossBRL

      assetMetrics[asset.id] = {
        quantity,
        averageCost,
        totalCostBRL,
        currentValueBRL,
        gainLossBRL,
        realizedGainLossBRL,
        percentageChange: totalCostBRL > 0 ? (gainLossBRL / totalCostBRL) * 100 : 0,
        asset,
      }

      totalInvestedBRL += totalCostBRL
      totalCurrentValueBRL += currentValueBRL
      totalRealizedGainLossBRL += realizedGainLossBRL
    }
  })

  return {
    assetMetrics,
    totalInvestedBRL,
    totalCurrentValueBRL,
    totalGainLossBRL: totalCurrentValueBRL - totalInvestedBRL + totalRealizedGainLossBRL,
    totalPercentageChange: totalInvestedBRL > 0 ? ((totalCurrentValueBRL - totalInvestedBRL) / totalInvestedBRL) * 100 : 0,
    cashBalanceBRL: portfolio.cashBalanceBRL,
  }
}
