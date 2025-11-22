import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { getUserIdFromSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const db = getDb()
    const operations = db
      .prepare(`
        SELECT o.*, a.name, a.symbol, a.category
        FROM operations o
        JOIN assets a ON o.asset_id = a.id
        WHERE o.user_id = ?
        ORDER BY o.operation_date DESC
      `)
      .all(userId)

    return NextResponse.json({ operations })
  } catch (error: any) {
    console.error("Erro ao buscar operações:", error)
    return NextResponse.json({ error: "Erro ao buscar operações" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { asset_id, type, quantity, unit_price, broker, operation_date, notes } = await request.json()

    if (!asset_id || !type || quantity === undefined || unit_price === undefined || !broker || !operation_date) {
      return NextResponse.json({ error: "Dados obrigatórios faltando" }, { status: 400 })
    }

    const db = getDb()
    const total = quantity * unit_price

    const operation = db
      .prepare(`
        INSERT INTO operations 
        (user_id, asset_id, type, quantity, unit_price, total, broker, operation_date, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(userId, asset_id, type, quantity, unit_price, total, broker, operation_date, notes || null)

    return NextResponse.json(
      {
        message: "Operação registrada com sucesso",
        operationId: operation.lastInsertRowid,
      },
      { status: 201 },
    )
  } catch (error: any) {
    console.error("Erro ao criar operação:", error)
    return NextResponse.json({ error: "Erro ao criar operação" }, { status: 500 })
  }
}
