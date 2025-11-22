import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const sessionId = request.cookies.get("sessionId")?.value

    if (!sessionId) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const db = getDb()
    const session = db
      .prepare("SELECT user_id, expires_at FROM sessions WHERE id = ?")
      .get(sessionId) as { user_id: number; expires_at: string } | undefined

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Sessão expirada" }, { status: 401 })
    }

    const user = db
      .prepare("SELECT id, email FROM users WHERE id = ?")
      .get(session.user_id) as { id: number; email: string }

    return NextResponse.json({ user })
  } catch (error: any) {
    console.error("Erro ao verificar sessão:", error)
    return NextResponse.json({ error: "Erro ao verificar autenticação" }, { status: 500 })
  }
}
