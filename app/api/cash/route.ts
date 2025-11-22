import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { getUserIdFromSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

    const db = getDb()
    const rows = db.prepare("SELECT * FROM cash_movements WHERE user_id = ? ORDER BY movement_date DESC, id DESC").all(userId)
    const deposits = db.prepare("SELECT COALESCE(SUM(amount),0) AS s FROM cash_movements WHERE user_id = ? AND type = 'deposit'").get(userId) as any
    const withdraws = db.prepare("SELECT COALESCE(SUM(amount),0) AS s FROM cash_movements WHERE user_id = ? AND type = 'withdraw'").get(userId) as any

    const ops = db.prepare("SELECT type, total FROM operations WHERE user_id = ?").all(userId) as any[]
    let netOps = 0
    for (const o of ops) {
      if ((o.type || '').toLowerCase() === 'buy') netOps -= Number(o.total) || 0
      else if ((o.type || '').toLowerCase() === 'sell') netOps += Number(o.total) || 0
    }

    const cashBalance = (Number(deposits.s) || 0) - (Number(withdraws.s) || 0) + netOps

    return NextResponse.json({ balance_brl: cashBalance, movements: rows })
  } catch (e: any) {
    return NextResponse.json({ error: "Erro ao buscar caixa" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

    const { type, amount, movement_date, notes } = await request.json()
    const t = (type || '').toLowerCase()
    if (!['deposit', 'withdraw'].includes(t)) return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
    const value = Number(amount)
    if (!value || value <= 0) return NextResponse.json({ error: 'Valor inválido' }, { status: 400 })
    const date = (movement_date || '').slice(0, 10)
    if (!date) return NextResponse.json({ error: 'Data inválida' }, { status: 400 })

    const db = getDb()
    const r = db
      .prepare("INSERT INTO cash_movements (user_id, type, amount, movement_date, notes) VALUES (?, ?, ?, ?, ?)")
      .run(userId, t, value, date, notes || null)

    return NextResponse.json({ message: 'Movimento registrado', movementId: r.lastInsertRowid }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: "Erro ao registrar caixa" }, { status: 500 })
  }
}