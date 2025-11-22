import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { getUserIdFromSession } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request)
    if (!userId) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const backupData = await request.json()
    const db = getDb()

    // Validar estrutura do backup
    if (!backupData.data?.assets || !backupData.data?.operations) {
      return NextResponse.json({ error: "Formato de backup inválido" }, { status: 400 })
    }

    // Mapear id->symbol dos ativos do backup (para compatibilidade com backups antigos)
    const assetIdToSymbol = new Map<number, string>()
    for (const a of backupData.data.assets) {
      if (typeof a.id === "number" && typeof a.symbol === "string") {
        assetIdToSymbol.set(a.id, a.symbol)
      }
    }

    // Importar ativos
    for (const asset of backupData.data.assets) {
      db.prepare(`
        INSERT OR IGNORE INTO assets 
        (user_id, name, symbol, category, current_price, currency)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(userId, asset.name, asset.symbol, asset.category, asset.current_price, asset.currency)
    }

    // Importar operações
    for (const op of backupData.data.operations) {
      const sym = op.symbol ?? (typeof op.asset_id === "number" ? assetIdToSymbol.get(op.asset_id) : undefined)
      const asset = sym
        ? (db
            .prepare("SELECT id FROM assets WHERE user_id = ? AND symbol = ?")
            .get(userId, sym) as { id: number } | undefined)
        : undefined

      if (asset) {
        db.prepare(`
          INSERT INTO operations 
          (user_id, asset_id, type, quantity, unit_price, total, broker, operation_date, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          userId,
          asset.id,
          op.type,
          op.quantity,
          op.unit_price,
          op.total ?? (Number(op.quantity) * Number(op.unit_price)),
          op.broker,
          op.operation_date,
          op.notes,
        )
      }
    }

    // Salvar backup importado
    db.prepare("INSERT INTO backups (user_id, backup_data) VALUES (?, ?)").run(userId, JSON.stringify(backupData))

    return NextResponse.json({ message: "Backup importado com sucesso" })
  } catch (error: any) {
    console.error("Erro ao importar backup:", error)
    return NextResponse.json({ error: "Erro ao importar backup" }, { status: 500 })
  }
}
