import { seedDemoData } from "@/lib/seed-db"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    seedDemoData()
    return NextResponse.json({ message: "Dados demo criados com sucesso" })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
