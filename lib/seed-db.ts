import { getDb } from "./db"
import { hashPasswordSecure } from "./auth"
import crypto from "crypto"

export function seedDemoData() {
  try {
    const db = getDb()

    // Verificar se já existe usuário demo
    const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get("demo@test.com")

    if (existingUser) {
      console.log("[v0] Dados demo já existem, pulando seed")
      return
    }

    const user = db
      .prepare("INSERT INTO users (email, password) VALUES (?, ?)")
      .run("demo@test.com", hashPasswordSecure("senha123"))

    const userId = user.lastInsertRowid as number
    console.log("[v0] Usuário demo criado com ID:", userId)

    const sessionId = crypto.randomBytes(32).toString("hex")
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()

    db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(sessionId, userId, expiresAt)

    const assets = [
      { name: "Apple", symbol: "AAPL", category: "Ação", price: 195.5 },
      { name: "Bitcoin", symbol: "BTC", category: "Criptomoeda", price: 45000.0 },
      { name: "Ethereum", symbol: "ETH", category: "Criptomoeda", price: 2500.0 },
      { name: "Vale S/A", symbol: "VALE3", category: "Ação BR", price: 58.75 },
      { name: "Petrobras", symbol: "PETR4", category: "Ação BR", price: 29.3 },
      { name: "Tesouro SELIC", symbol: "SELIC", category: "Tesouro", price: 1.0 },
    ]

    const assetIds: Record<string, number> = {}

    for (const asset of assets) {
      const result = db
        .prepare(
          "INSERT INTO assets (user_id, name, symbol, category, current_price, currency) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .run(userId, asset.name, asset.symbol, asset.category, asset.price, "BRL")

      assetIds[asset.symbol] = result.lastInsertRowid as number
    }

    console.log("[v0] Ativos criados:", assetIds)

    const operations = [
      { symbol: "AAPL", type: "compra", qty: 10, price: 150.0, date: "2024-01-15", broker: "B3" },
      { symbol: "AAPL", type: "compra", qty: 5, price: 170.0, date: "2024-02-20", broker: "B3" },
      { symbol: "BTC", type: "compra", qty: 0.5, price: 40000.0, date: "2024-01-10", broker: "Binance" },
      { symbol: "VALE3", type: "compra", qty: 100, price: 55.0, date: "2024-01-05", broker: "B3" },
      { symbol: "VALE3", type: "compra", qty: 50, price: 56.5, date: "2024-02-15", broker: "B3" },
      { symbol: "ETH", type: "compra", qty: 1.5, price: 2200.0, date: "2024-01-20", broker: "Coinbase" },
      { symbol: "PETR4", type: "compra", qty: 200, price: 28.0, date: "2024-02-01", broker: "B3" },
      { symbol: "SELIC", type: "compra", qty: 1000, price: 1.0, date: "2024-01-01", broker: "Tesouro" },
    ]

    for (const op of operations) {
      const assetId = assetIds[op.symbol]
      if (assetId) {
        db.prepare(
          "INSERT INTO operations (user_id, asset_id, type, quantity, unit_price, total, broker, operation_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        ).run(userId, assetId, op.type, op.qty, op.price, op.qty * op.price, op.broker, op.date, "Operação demo")
      }
    }

    console.log("[v0] Operações criadas com sucesso")
    console.log("[v0] Dados demo inicializados! Use: demo@test.com / senha123")
  } catch (error) {
    console.error("[v0] Erro ao fazer seed dos dados:", error)
  }
}
