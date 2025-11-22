"use client"

import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { RecommendationsPanel, type Recommendation } from "@/components/recommendations-panel"
import { loadPortfolio, calculatePortfolioMetrics } from "@/lib/investment-store"
import { Button } from "@/components/ui/button"
import { syncPrices } from "@/lib/api-client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    ;(async () => {
      const portfolio = await loadPortfolio()
      const metrics = calculatePortfolioMetrics(portfolio)

    const recs: Recommendation[] = []

    Object.entries(metrics.assetMetrics).forEach(([assetId, data]: any) => {
      const priceChangePercent = data.percentageChange

      if (priceChangePercent < -15) {
        recs.push({
          id: `buy_${assetId}`,
          assetId,
          assetName: data.asset.name,
          type: "buy",
          reason: "Preço em queda - Oportunidade de compra",
          details: `O ativo caiu ${Math.abs(priceChangePercent).toFixed(1)}% abaixo do custo médio. Use DCA para comprar em múltiplas etapas e reduzir seu preço médio. Momento ideal para contrarian investing.`,
          priority: priceChangePercent < -25 ? "high" : "medium",
          currentPrice: data.currentValueBRL / data.quantity,
          averagePrice: data.averageCost,
          percentageDiff: priceChangePercent,
        })
      }

      if (priceChangePercent > 30) {
        recs.push({
          id: `sell_${assetId}`,
          assetId,
          assetName: data.asset.name,
          type: "sell",
          reason: "Ganho significativo - Considere realizar lucro",
          details: `O ativo valorizou ${priceChangePercent.toFixed(1)}%. Considere vender parte da posição para realizar lucros e reduzir risco. Lembre-se: "Venda quando todos estão otimistas".`,
          priority: "medium",
          currentPrice: data.currentValueBRL / data.quantity,
          averagePrice: data.averageCost,
          percentageDiff: priceChangePercent,
        })
      }

      if (priceChangePercent >= -15 && priceChangePercent <= 5) {
        recs.push({
          id: `dca_${assetId}`,
          assetId,
          assetName: data.asset.name,
          type: "buy",
          reason: "Oportunidade de DCA - Preço favorável",
          details: `Preço próximo ao custo médio com pequena variação. Bom momento para investimento programado (DCA) ou manutenção da posição.`,
          priority: "low",
          currentPrice: data.currentValueBRL / data.quantity,
          averagePrice: data.averageCost,
          percentageDiff: priceChangePercent,
        })
      }
    })

      setRecommendations(recs)
      setLoading(false)
    })()
  }, [])

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Recomendações Inteligentes</h1>
          <p className="text-muted-foreground">Análise DCA e contrarian investing para sua carteira</p>
          <div className="mt-4">
            <Button
              variant="outline"
              onClick={async () => {
                setSyncing(true)
                try {
                  await syncPrices()
                  const portfolio = await loadPortfolio()
                  const metrics = calculatePortfolioMetrics(portfolio)
                  const recs: Recommendation[] = []
                  Object.entries(metrics.assetMetrics).forEach(([assetId, data]: any) => {
                    const priceChangePercent = data.percentageChange
                    if (priceChangePercent < -15) {
                      recs.push({
                        id: `buy_${assetId}`,
                        assetId,
                        assetName: data.asset.name,
                        type: "buy",
                        reason: "Preço em queda - Oportunidade de compra",
                        details: `O ativo caiu ${Math.abs(priceChangePercent).toFixed(1)}% abaixo do custo médio. Use DCA para comprar em múltiplas etapas e reduzir seu preço médio. Momento ideal para contrarian investing.`,
                        priority: priceChangePercent < -25 ? "high" : "medium",
                        currentPrice: data.currentValueBRL / data.quantity,
                        averagePrice: data.averageCost,
                        percentageDiff: priceChangePercent,
                      })
                    }
                    if (priceChangePercent > 30) {
                      recs.push({
                        id: `sell_${assetId}`,
                        assetId,
                        assetName: data.asset.name,
                        type: "sell",
                        reason: "Ganho significativo - Considere realizar lucro",
                        details: `O ativo valorizou ${priceChangePercent.toFixed(1)}%. Considere vender parte da posição para realizar lucros e reduzir risco. Lembre-se: "Venda quando todos estão otimistas".`,
                        priority: "medium",
                        currentPrice: data.currentValueBRL / data.quantity,
                        averagePrice: data.averageCost,
                        percentageDiff: priceChangePercent,
                      })
                    }
                    if (priceChangePercent >= -15 && priceChangePercent <= 5) {
                      recs.push({
                        id: `dca_${assetId}`,
                        assetId,
                        assetName: data.asset.name,
                        type: "buy",
                        reason: "Oportunidade de DCA - Preço favorável",
                        details: `Preço próximo ao custo médio com pequena variação. Bom momento para investimento programado (DCA) ou manutenção da posição.`,
                        priority: "low",
                        currentPrice: data.currentValueBRL / data.quantity,
                        averagePrice: data.averageCost,
                        percentageDiff: priceChangePercent,
                      })
                    }
                  })
                  setRecommendations(recs)
                } catch (err) {
                } finally {
                  setSyncing(false)
                }
              }}
              disabled={syncing}
            >
              {syncing ? "Sincronizando..." : "Atualizar recomendações"}
            </Button>
          </div>
        </div>

        {!loading && <RecommendationsPanel recommendations={recommendations} />}

        <Card className="mt-8 bg-muted/30">
          <CardHeader>
            <CardTitle className="text-base">Como funciona o Sistema de Recomendações?</CardTitle>
            <CardDescription>Lógica de análise DCA e contrarian investing</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <h4 className="font-semibold mb-2">Recomendações de Compra (Queda {">"} 15%)</h4>
              <p className="text-muted-foreground">
                Quando um ativo cai mais de 15% abaixo do custo médio, é hora de ter coragem quando outros têm medo. Use
                DCA para comprar em múltiplas etapas e reduzir seu preço de entrada.
              </p>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Recomendações de Venda (Ganho {">"} 30%)</h4>
              <p className="text-muted-foreground">
                Quando um ativo sobe mais de 30%, considere vender parte para realizar lucros. Lembre-se: "Venda quando
                todos estão falando bem."
              </p>
            </div>

            <div>
              <h4 className="font-semibold mb-2">DCA Strategy (-15% até +5%)</h4>
              <p className="text-muted-foreground">
                Preços próximos ao custo médio são ideais para investimento programado regular (DCA - Dollar Cost
                Averaging). Compre consistentemente para suavizar volatilidade.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </>
  )
}
