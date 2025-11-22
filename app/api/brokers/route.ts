import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { getUserIdFromSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    const db = getDb()
    const rows = db.prepare("SELECT id, name FROM brokers WHERE user_id = ? ORDER BY name").all(userId)
    return NextResponse.json({ brokers: rows })
  } catch (e: any) {
    return NextResponse.json({ error: "Erro ao buscar corretores" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    const { name } = await request.json()
    const n = String(name || "").trim()
    if (!n) return NextResponse.json({ error: "Nome inválido" }, { status: 400 })
    const db = getDb()
    const r = db.prepare("INSERT OR IGNORE INTO brokers (user_id, name) VALUES (?, ?)").run(userId, n)
    const insertedId = Number(r.lastInsertRowid || 0)
    const row = db.prepare("SELECT id, name FROM brokers WHERE user_id = ? AND name = ?").get(userId, n) as any
    return NextResponse.json({ message: "Corretora criada", broker: row || { id: insertedId, name: n } }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: "Erro ao criar corretora" }, { status: 500 })
  }
}