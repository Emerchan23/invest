import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { generateSessionId, hashPasswordSecure } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email e senha são obrigatórios" }, { status: 400 })
    }

    const db = getDb()
    const hashedPassword = hashPasswordSecure(password)

    try {
      const user = db.prepare("INSERT INTO users (email, password) VALUES (?, ?)").run(email, hashedPassword)

      const sessionId = generateSessionId()
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 dias

      db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(
        sessionId,
        user.lastInsertRowid,
        expiresAt.toISOString(),
      )

      const response = NextResponse.json(
        {
          message: "Usuário registrado com sucesso",
          userId: user.lastInsertRowid,
          email,
        },
        { status: 201 },
      )

      response.cookies.set("sessionId", sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
      })

      return response
    } catch (err: any) {
      if (err.message.includes("UNIQUE constraint failed")) {
        return NextResponse.json({ error: "Este email já está cadastrado" }, { status: 409 })
      }
      throw err
    }
  } catch (error: any) {
    console.error("Erro no registro:", error)
    return NextResponse.json({ error: "Erro ao registrar usuário" }, { status: 500 })
  }
}
