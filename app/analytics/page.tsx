"use client"

import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { PortfolioCharts } from "@/components/portfolio-charts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { loadPortfolio, calculatePortfolioMetrics } from "@/lib/investment-store"

export default function Analytics() {
  const [metrics, setMetrics] = useState<any>(null)

  useEffect(() => {
    ;(async () => {
      const portfolio = await loadPortfolio()
      const calculated = calculatePortfolioMetrics(portfolio)
      setMetrics(calculated)
    })()
  }, [])

  if (!metrics) return null

  const bestPerformer = Object.entries(metrics.assetMetrics)
    .map(([_, data]: any) => ({ ...data, id: _ }))
    .sort((a, b) => b.percentageChange - a.percentageChange)[0]

  const worstPerformer = Object.entries(metrics.assetMetrics)
    .map(([_, data]: any) => ({ ...data, id: _ }))
    .sort((a, b) => a.percentageChange - b.percentageChange)[0]

  const assetsInProfit = Object.entries(metrics.assetMetrics).filter(([_, data]: any) => data.gainLossBRL > 0).length
  const totalAssets = Object.entries(metrics.assetMetrics).length

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Análise e Gráficos</h1>
          <p className="text-muted-foreground">Visualize a performance de sua carteira de investimentos</p>
        </div>

        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Ativos no Lucro</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {assetsInProfit}/{totalAssets}
              </div>
              <Badge className="mt-2" variant="default">
                {Math.round((assetsInProfit / totalAssets) * 100)}%
              </Badge>
            </CardContent>
          </Card>

          {bestPerformer && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Melhor Ativo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-chart-2">{bestPerformer.asset.symbol}</div>
                <p className="text-sm text-muted-foreground mt-1">+{bestPerformer.percentageChange.toFixed(2)}%</p>
              </CardContent>
            </Card>
          )}

          {worstPerformer && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Pior Ativo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive">{worstPerformer.asset.symbol}</div>
                <p className="text-sm text-muted-foreground mt-1">{worstPerformer.percentageChange.toFixed(2)}%</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total de Ativos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalAssets}</div>
              <p className="text-sm text-muted-foreground mt-1">Na carteira</p>
            </CardContent>
          </Card>
        </div>

        <PortfolioCharts assetMetrics={metrics.assetMetrics} totalCurrentValue={metrics.totalCurrentValueBRL} />
      </main>
    </>
  )
}
