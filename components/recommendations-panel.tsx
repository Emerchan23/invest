"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AlertCircle, TrendingDown, TrendingUp, Target, Lightbulb } from "lucide-react"
import Link from "next/link"

export interface Recommendation {
  id: string
  assetId: string
  assetName: string
  type: "buy" | "sell"
  reason: string
  details: string
  priority: "high" | "medium" | "low"
  currentPrice: number
  averagePrice: number
  percentageDiff: number
}

interface RecommendationsPanelProps {
  recommendations: Recommendation[]
}

export function RecommendationsPanel({ recommendations }: RecommendationsPanelProps) {
  if (!recommendations.length) {
    return (
      <Card className="border-2 border-dashed border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-primary" />
            Recomendações Inteligentes
          </CardTitle>
          <CardDescription>Sistema de DCA e análise contrarian</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <p className="text-muted-foreground">Sua carteira está bem posicionada no momento!</p>
            <p className="text-sm text-muted-foreground mt-2">Continue monitorando seus ativos</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const buyRecommendations = recommendations.filter((r) => r.type === "buy")
  const sellRecommendations = recommendations.filter((r) => r.type === "sell")

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-primary" />
            Recomendações Inteligentes
          </CardTitle>
          <CardDescription>Análise baseada em DCA e contrarian investing</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {buyRecommendations.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold text-lg flex items-center gap-2 text-chart-2">
                <TrendingDown className="w-4 h-4" />
                Oportunidades de Compra
              </h3>
              <div className="space-y-3">
                {buyRecommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className={`p-4 rounded-lg border-2 ${
                      rec.priority === "high"
                        ? "border-chart-2/50 bg-chart-2/5"
                        : rec.priority === "medium"
                          ? "border-primary/30 bg-primary/5"
                          : "border-border"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <p className="font-semibold text-base">{rec.assetName}</p>
                        <p className="text-sm text-muted-foreground">{rec.reason}</p>
                      </div>
                      {rec.priority === "high" && <Target className="w-5 h-5 text-chart-2 flex-shrink-0 ml-2" />}
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-3 p-3 bg-muted/50 rounded">
                      <div>
                        <p className="text-xs text-muted-foreground">Preço Atual</p>
                        <p className="font-mono text-sm">
                          R$ {rec.currentPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Preço Médio</p>
                        <p className="font-mono text-sm">
                          R$ {rec.averagePrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Diferença</p>
                        <p
                          className={`font-mono text-sm font-semibold ${rec.percentageDiff < 0 ? "text-chart-2" : ""}`}
                        >
                          {rec.percentageDiff > 0 ? "+" : ""}
                          {rec.percentageDiff.toFixed(1)}%
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground mb-3">{rec.details}</p>

                    <Link href="/new-operation">
                      <Button size="sm" className="w-full gap-2">
                        <TrendingDown className="w-4 h-4" />
                        Adicionar Compra
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sellRecommendations.length > 0 && (
            <div className="space-y-3 mt-6">
              <h3 className="font-semibold text-lg flex items-center gap-2 text-chart-3">
                <TrendingUp className="w-4 h-4" />
                Oportunidades de Venda
              </h3>
              <div className="space-y-3">
                {sellRecommendations.map((rec) => (
                  <div key={rec.id} className="p-4 rounded-lg border-2 border-chart-3/30 bg-chart-3/5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <p className="font-semibold text-base">{rec.assetName}</p>
                        <p className="text-sm text-muted-foreground">{rec.reason}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-3 p-3 bg-muted/50 rounded">
                      <div>
                        <p className="text-xs text-muted-foreground">Preço Atual</p>
                        <p className="font-mono text-sm">
                          R$ {rec.currentPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Preço Médio</p>
                        <p className="font-mono text-sm">
                          R$ {rec.averagePrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Ganho</p>
                        <p className="font-mono text-sm font-semibold text-chart-3">
                          +{rec.percentageDiff.toFixed(1)}%
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground">{rec.details}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-2 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertCircle className="w-4 h-4" />
            Filosofia de Investimento
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2 text-muted-foreground">
          <p>"Seja ganancioso quando outros têm medo e tenha medo quando outros são gananciosos" - Warren Buffett</p>
          <p className="text-xs pt-2 border-t border-primary/20">
            Este sistema recomenda compras quando os preços caem (oportunidade) e vendas quando há ganhos significativos
            (realização de lucro). Use DCA (investimento programado) para suavizar os preços de compra.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
