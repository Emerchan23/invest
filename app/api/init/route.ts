import { NextResponse } from "next/server"
import { seedDemoData } from "@/lib/seed-db"

export async function GET() {
  try {
    console.log("[v0] Iniciando seed de dados...")
    seedDemoData()
    return NextResponse.json({
      message: "Banco de dados inicializado com sucesso",
      credentials: {
        email: "demo@test.com",
        password: "senha123",
      },
    })
  } catch (error: any) {
    console.error("[v0] Erro ao inicializar:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
