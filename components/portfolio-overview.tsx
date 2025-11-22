"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, DollarSign, Target } from "lucide-react"

interface PortfolioOverviewProps {
  totalInvested: number
  totalValue: number
  gainLoss: number
  percentageChange: number
}

export function PortfolioOverview({ totalInvested, totalValue, gainLoss, percentageChange }: PortfolioOverviewProps) {
  const isPositive = gainLoss >= 0

  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Investido</CardTitle>
          <DollarSign className="w-4 h-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            R$ {totalInvested.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Valor Atual</CardTitle>
          <Target className="w-4 h-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            R$ {totalValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Ganho/Perda</CardTitle>
          {isPositive ? (
            <TrendingUp className="w-4 h-4 text-chart-2" />
          ) : (
            <TrendingDown className="w-4 h-4 text-destructive" />
          )}
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${isPositive ? "text-chart-2" : "text-destructive"}`}>
            R$ {gainLoss.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Rendimento</CardTitle>
          {isPositive ? (
            <TrendingUp className="w-4 h-4 text-chart-2" />
          ) : (
            <TrendingDown className="w-4 h-4 text-destructive" />
          )}
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${isPositive ? "text-chart-2" : "text-destructive"}`}>
            {percentageChange.toFixed(2)}%
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
