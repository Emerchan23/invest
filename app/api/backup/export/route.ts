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

    const user = db.prepare("SELECT email FROM users WHERE id = ?").get(userId) as { email: string }
    const assets = db.prepare("SELECT * FROM assets WHERE user_id = ?").all(userId)
    const operations = db
      .prepare(
        `
        SELECT o.*, a.symbol AS symbol
        FROM operations o
        JOIN assets a ON a.id = o.asset_id
        WHERE o.user_id = ?
        `,
      )
      .all(userId)

    const backupData = {
      version: "1.0",
      exportDate: new Date().toISOString(),
      user: {
        email: user.email,
        userId: userId,
      },
      data: {
        assets,
        operations,
      },
    }

    // Salvar backup no banco
    db.prepare("INSERT INTO backups (user_id, backup_data) VALUES (?, ?)").run(userId, JSON.stringify(backupData))

    return NextResponse.json(backupData)
  } catch (error: any) {
    console.error("Erro ao exportar backup:", error)
    return NextResponse.json({ error: "Erro ao exportar backup" }, { status: 500 })
  }
}
