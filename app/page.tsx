"use client"

import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { PortfolioOverview } from "@/components/portfolio-overview"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownLeft, BarChart3, Zap, Wallet } from "lucide-react"
import Link from "next/link"
import { WisdomBanner } from "@/components/wisdom-banner"
import { fetchAssets, fetchOperations, syncPrices } from "@/lib/api-client"
import { useAuth } from "@/providers/auth-provider"

export default function Dashboard() {
  const { user } = useAuth()
  const [assets, setAssets] = useState<any[]>([])
  const [operations, setOperations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      if (!user) {
        setLoading(false)
        return
      }
      try {
        try {
          await syncPrices()
        } catch {}
        const assetsResponse = await fetchAssets()
        const operationsResponse = await fetchOperations()

        setAssets(assetsResponse.assets || [])
        setOperations(operationsResponse.operations || [])
      } catch (error: any) {
        if (error?.status !== 401) console.error("Erro ao carregar dados:", error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [user])

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Navbar />
      </div>
    )

  // Calcular métricas
  let totalInvested = 0
  let totalValue = 0
  const assetMetrics: Record<string, any> = {}

  assets.forEach((asset) => {
    const assetOps = operations.filter((op) => op.asset_id === asset.id)
    let quantity = 0
    let totalCost = 0

    assetOps.forEach((op) => {
      const total = op.quantity * op.unit_price
      if (op.type === "buy" || op.type === "compra") {
        quantity += op.quantity
        totalCost += total
      } else {
        quantity -= op.quantity
        totalCost -= (total / quantity) * op.quantity
      }
    })

    if (quantity > 0) {
      const avgCost = totalCost / quantity
      const currentValue = quantity * asset.current_price
      const gainLoss = currentValue - totalCost

      assetMetrics[asset.id] = {
        quantity,
        avgCost,
        totalCost,
        currentValue,
        gainLoss,
        percentageChange: (gainLoss / totalCost) * 100,
        asset,
      }

      totalInvested += totalCost
      totalValue += currentValue
    }
  })

  const recentOps = operations
    .sort((a, b) => new Date(b.operation_date).getTime() - new Date(a.operation_date).getTime())
    .slice(0, 5)

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <WisdomBanner />

        <div className="mb-8 mt-6">
          <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Acompanhe sua carteira de investimentos em tempo real</p>
        </div>

        <PortfolioOverview
          totalInvested={totalInvested}
          totalValue={totalValue}
          gainLoss={totalValue - totalInvested}
          percentageChange={((totalValue - totalInvested) / totalInvested) * 100}
        />

        <div className="grid gap-6 mt-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Ativos na Carteira</CardTitle>
                <CardDescription>Resumo de todos os seus investimentos</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(assetMetrics).length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                      Nenhum ativo cadastrado. Comece adicionando uma operação.
                    </p>
                  ) : (
                    Object.entries(assetMetrics).map(([assetId, data]: any) => {
                      const isPositive = data.gainLoss >= 0
                      return (
                        <div
                          key={assetId}
                          className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-4 flex-1">
                            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                              <span className="text-sm font-bold text-primary">
                                {data.asset.symbol.substring(0, 2)}
                              </span>
                            </div>
                            <div className="flex-1">
                              <p className="font-medium">{data.asset.name}</p>
                              <p className="text-sm text-muted-foreground">{data.quantity} unidades</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">
                              R$ {data.currentValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                            </p>
                            <p
                              className={`text-sm flex items-center justify-end gap-1 ${
                                isPositive ? "text-chart-2" : "text-destructive"
                              }`}
                            >
                              {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                              {data.percentageChange.toFixed(2)}%
                            </p>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Ações Rápidas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/new-operation" className="block">
                  <Button className="w-full gap-2" variant="default">
                    <ArrowUpRight className="w-4 h-4" />
                    Nova Compra
                  </Button>
                </Link>
                <Link href="/portfolio" className="block">
                  <Button className="w-full gap-2 bg-transparent" variant="outline">
                    <Wallet className="w-4 h-4" />
                    Ver Carteira
                  </Button>
                </Link>
                <Link href="/analytics" className="block">
                  <Button className="w-full gap-2 bg-transparent" variant="outline">
                    <BarChart3 className="w-4 h-4" />
                    Análise & Gráficos
                  </Button>
                </Link>
                <Link href="/reports" className="block">
                  <Button className="w-full gap-2 bg-transparent" variant="outline">
                    Relatórios
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap className="w-4 h-4 text-chart-2" />
                  Dicas
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>✓ Diversifique seus investimentos</p>
                <p>✓ Acompanhe regularmente seus ganhos</p>
                <p>✓ Registre todas as operações</p>
                <p>✓ Use relatórios para análise</p>
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Operações Recentes</CardTitle>
            <CardDescription>Suas últimas 5 transações</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentOps.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">Nenhuma operação registrada ainda.</p>
              ) : (
                recentOps.map((op) => (
                  <div key={op.id} className="flex items-center justify-between p-3 border border-border rounded-lg">
                    <div className="flex items-center gap-3">
                      {op.type === "buy" || op.type === "compra" ? (
                        <div className="w-8 h-8 rounded-full bg-chart-2/10 flex items-center justify-center">
                          <ArrowDownLeft className="w-4 h-4 text-chart-2" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-chart-3/10 flex items-center justify-center">
                          <ArrowUpRight className="w-4 h-4 text-chart-3" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium">{op.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(op.operation_date).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{op.quantity} unid.</p>
                      <p className="text-sm text-muted-foreground">
                        R$ {op.unit_price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </>
  )
}
