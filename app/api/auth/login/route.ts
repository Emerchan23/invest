import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { generateSessionId, verifyPasswordSecure } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email e senha são obrigatórios" }, { status: 400 })
    }

    const db = getDb()
    const row = db.prepare("SELECT id, email, password FROM users WHERE email = ?").get(email) as any
    if (!row || !verifyPasswordSecure(password, row.password)) {
      return NextResponse.json({ error: "Email ou senha incorretos" }, { status: 401 })
    }

    const sessionId = generateSessionId()
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

    db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(
      sessionId,
      row.id,
      expiresAt.toISOString(),
    )

    const response = NextResponse.json(
      {
        message: "Login bem-sucedido",
        userId: row.id,
        email: row.email,
      },
      { status: 200 },
    )

    response.cookies.set("sessionId", sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    })

    return response
  } catch (error: any) {
    console.error("Erro no login:", error)
    return NextResponse.json({ error: "Erro ao fazer login" }, { status: 500 })
  }
}
