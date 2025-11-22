import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const sessionId = request.cookies.get("sessionId")?.value

    if (sessionId) {
      const db = getDb()
      db.prepare("DELETE FROM sessions WHERE id = ?").run(sessionId)
    }

    const response = NextResponse.json({ message: "Logout bem-sucedido" })
    response.cookies.delete("sessionId")

    return response
  } catch (error: any) {
    console.error("Erro no logout:", error)
    return NextResponse.json({ error: "Erro ao fazer logout" }, { status: 500 })
  }
}
