"use client"

import { useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"

interface PortfolioChartsProps {
  assetMetrics: Record<string, any>
  totalCurrentValue: number
}

export function PortfolioCharts({ assetMetrics, totalCurrentValue }: PortfolioChartsProps) {
  const pieData = useMemo(() => {
    return Object.entries(assetMetrics)
      .map(([_, data]: any) => ({
        name: data.asset.name,
        value: data.currentValueBRL,
        percentage: (data.currentValueBRL / totalCurrentValue) * 100,
      }))
      .sort((a, b) => b.value - a.value)
  }, [assetMetrics, totalCurrentValue])

  const performanceData = useMemo(() => {
    return Object.entries(assetMetrics)
      .map(([_, data]: any) => ({
        name: data.asset.symbol,
        investido: data.totalCostBRL,
        atual: data.currentValueBRL,
        ganho: data.gainLossBRL,
      }))
      .sort((a, b) => b.atual - a.atual)
      .slice(0, 8)
  }, [assetMetrics])

  const COLORS = ["#8b5cf6", "#0ea5e9", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"]

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Alocação da Carteira</CardTitle>
          <CardDescription>Distribuição percentual dos ativos</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry: any) => `${entry.name} ${Number(entry.payload?.percentage || 0).toFixed(1)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => `R$ ${Number(value).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="mt-6 space-y-2">
            {pieData.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span>{item.name}</span>
                </div>
                <span className="font-medium">{item.percentage.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Performance dos Ativos</CardTitle>
          <CardDescription>Comparação entre investido vs valor atual</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={performanceData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
              <YAxis stroke="hsl(var(--muted-foreground))" />
              <Tooltip
                formatter={(value) => `R$ ${Number(value).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "0.5rem",
                }}
              />
              <Bar dataKey="investido" fill="#0ea5e9" name="Investido" />
              <Bar dataKey="atual" fill="#06b6d4" name="Valor Atual" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Ganhos/Perdas por Ativo</CardTitle>
          <CardDescription>Análise de rentabilidade detalhada</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-0 divide-y divide-border">
            {Object.entries(assetMetrics)
              .map(([_, data]: any) => ({
                ...data,
                id: _,
              }))
              .sort((a, b) => b.gainLossBRL - a.gainLossBRL)
              .map((data: any) => {
                const isPositive = data.gainLossBRL >= 0
                const percentageWidth = Math.abs(data.percentageChange) > 100 ? 100 : Math.abs(data.percentageChange)

                return (
                  <div key={data.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-medium">{data.asset.symbol}</p>
                        <p className="text-sm text-muted-foreground">{data.asset.name}</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${isPositive ? "text-chart-2" : "text-destructive"}`}>
                          {isPositive ? "+" : ""}
                          {data.percentageChange.toFixed(2)}%
                        </p>
                        <p className="text-sm text-muted-foreground">
                          R$ {data.gainLossBRL.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${isPositive ? "bg-chart-2" : "bg-destructive"}`}
                        style={{ width: `${percentageWidth}%` }}
                      />
                    </div>
                  </div>
                )
              })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
