"use client"

import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Search } from "lucide-react"
import { loadPortfolio, calculatePortfolioMetrics, getAssetTransactions } from "@/lib/investment-store"
import { createCashMovement, fetchCash, fetchOperations, syncPrices } from "@/lib/api-client"
import Link from "next/link"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from "@/components/ui/pagination"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function Portfolio() {
  const [metrics, setMetrics] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [syncing, setSyncing] = useState(false)
  const [autoUpdate, setAutoUpdate] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<string>("")
  const [page, setPage] = useState(1)
  const pageSize = 15
  const [tab, setTab] = useState("resumo")
  const [cashForm, setCashForm] = useState({ type: "deposit", amount: "", date: new Date().toLocaleDateString("pt-BR"), notes: "" })
  const parseDateBRToISO = (s: string) => {
    const m = /^\s*(\d{1,2})[\/](\d{1,2})[\/](\d{4})\s*$/.exec(s || "")
    if (!m) return ""
    const dd = Number(m[1])
    const mm = Number(m[2])
    const yyyy = Number(m[3])
    const dt = new Date(yyyy, mm - 1, dd)
    return dt.toISOString().split("T")[0]
  }
  const formatDateBR = (iso: string) => {
    const d = new Date(iso)
    const dd = String(d.getDate()).padStart(2, "0")
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const yyyy = d.getFullYear()
    return `${dd}/${mm}/${yyyy}`
  }
  const [cashMovements, setCashMovements] = useState<any[]>([])
  const [operations, setOperations] = useState<any[]>([])

  useEffect(() => {
    ;(async () => {
      const portfolio = await loadPortfolio()
      const calculated = calculatePortfolioMetrics(portfolio)
      setMetrics(calculated)
      setLastUpdated(new Date().toLocaleTimeString("pt-BR"))
      try {
        const cash = await fetchCash()
        setCashMovements(cash.movements || [])
      } catch {}
      try {
        const ops = await fetchOperations()
        setOperations(ops.operations || [])
      } catch {}
    })()
  }, [])

  useEffect(() => {
    try {
      const saved = localStorage.getItem("investhub:autoUpdate")
      if (saved !== null) setAutoUpdate(saved === "true")
    } catch {}
  }, [])

  useEffect(() => {
    setPage(1)
  }, [searchTerm])

  useEffect(() => {
    if (!autoUpdate) return
    const interval = setInterval(async () => {
      try {
        await syncPrices()
        const portfolio = await loadPortfolio()
        const calculated = calculatePortfolioMetrics(portfolio)
        setMetrics(calculated)
        setLastUpdated(new Date().toLocaleTimeString("pt-BR"))
      } catch {}
    }, 60000)
    return () => clearInterval(interval)
  }, [autoUpdate])

  useEffect(() => {
    try {
      localStorage.setItem("investhub:autoUpdate", autoUpdate ? "true" : "false")
    } catch {}
  }, [autoUpdate])

  if (!metrics) return null

  const filteredAssets = Object.entries(metrics.assetMetrics).filter(
    ([_, data]: any) =>
      data.asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      data.asset.symbol.toLowerCase().includes(searchTerm.toLowerCase()),
  )
  const assetCount = filteredAssets.length
  const pageCount = Math.max(1, Math.ceil(assetCount / pageSize))
  const startIndex = (page - 1) * pageSize
  const endIndex = startIndex + pageSize
  const paginatedAssets = filteredAssets.slice(startIndex, endIndex)

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Minha Carteira</h1>
          <p className="text-muted-foreground">Análise detalhada de todos os seus ativos</p>
          <div className="mt-4">
            <Button
              variant="outline"
              onClick={async () => {
                setSyncing(true)
                try {
                  await syncPrices()
                  const portfolio = await loadPortfolio()
                  const calculated = calculatePortfolioMetrics(portfolio)
                  setMetrics(calculated)
                  setLastUpdated(new Date().toLocaleTimeString("pt-BR"))
                } catch (err) {
                  console.error("Falha ao sincronizar preços", err)
                } finally {
                  setSyncing(false)
                }
              }}
              disabled={syncing}
            >
              {syncing ? "Sincronizando..." : "Sincronizar preços"}
            </Button>
            <Button
              variant={autoUpdate ? "default" : "outline"}
              className="ml-2"
              onClick={() => setAutoUpdate((v) => !v)}
            >
              {autoUpdate ? "Atualização automática: ON" : "Atualização automática: OFF"}
            </Button>
            {lastUpdated && (
              <span className="ml-3 text-xs text-muted-foreground">Atualizado: {lastUpdated}</span>
            )}
          </div>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v)} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="resumo">Resumo</TabsTrigger>
            <TabsTrigger value="ativos">Ativos</TabsTrigger>
            <TabsTrigger value="caixa">Caixa</TabsTrigger>
            <TabsTrigger value="historico">Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="resumo">
        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Saldo em Caixa</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">R$ {(metrics.cashBalanceBRL || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Investido</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                R$ {metrics.totalInvestedBRL.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Valor Atual</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                R$ {metrics.totalCurrentValueBRL.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Ganho/Perda</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${metrics.totalGainLossBRL >= 0 ? "text-chart-2" : "text-destructive"}`}
              >
                R$ {metrics.totalGainLossBRL.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Rendimento %</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${metrics.totalPercentageChange >= 0 ? "text-chart-2" : "text-destructive"}`}
              >
                {metrics.totalPercentageChange.toFixed(2)}%
              </div>
            </CardContent>
          </Card>
        </div>
          </TabsContent>

          <TabsContent value="caixa">
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Registrar Depósito/Saque</CardTitle>
            <CardDescription>Controle seu saldo em caixa</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4 items-end">
              <div>
                <label className="text-sm block mb-1">Tipo</label>
                <select className="w-full border rounded px-3 py-2" value={cashForm.type} onChange={(e) => setCashForm({ ...cashForm, type: e.target.value })}>
                  <option value="deposit">Depósito</option>
                  <option value="withdraw">Saque</option>
                </select>
              </div>
              <div>
                <label className="text-sm block mb-1">Valor (R$)</label>
                <Input inputMode="decimal" placeholder="0,00" value={cashForm.amount} onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })} />
              </div>
              <div>
                <label className="text-sm block mb-1">Data</label>
                <Input inputMode="numeric" placeholder="dd/mm/aaaa" value={cashForm.date} onChange={(e) => setCashForm({ ...cashForm, date: e.target.value })} />
              </div>
              <div>
                <Button
                  onClick={async () => {
                    try {
                      const iso = parseDateBRToISO(cashForm.date) || new Date().toISOString().split("T")[0]
                      const amountNum = (() => {
                        const cleaned = cashForm.amount.replace(/[^0-9.,]/g, "")
                        const lastSep = Math.max(cleaned.lastIndexOf(","), cleaned.lastIndexOf("."))
                        if (lastSep === -1) return Number(cleaned)
                        const intPart = cleaned.slice(0, lastSep).replace(/[.,]/g, "")
                        const fracPart = cleaned.slice(lastSep + 1)
                        return Number(`${intPart}.${fracPart}`)
                      })()
                      await createCashMovement(cashForm.type as any, amountNum, iso, "")
                      const portfolio = await loadPortfolio()
                      const calculated = calculatePortfolioMetrics(portfolio)
                      setMetrics(calculated)
                      setLastUpdated(new Date().toLocaleTimeString("pt-BR"))
                      try {
                        const cash = await fetchCash()
                        setCashMovements(cash.movements || [])
                      } catch {}
                    } catch (err) {
                      console.error("Falha ao registrar caixa", err)
                    }
                  }}
                >Registrar</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Histórico de Depósitos/Saques</CardTitle>
            <CardDescription>Todos os movimentos de caixa</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {(cashMovements || []).map((m, i) => (
                <div key={i} className="py-3 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded ${m.type === 'deposit' ? 'bg-chart-2/10 text-chart-2' : 'bg-destructive/10 text-destructive'}`}>{m.type === 'deposit' ? 'Depósito' : 'Saque'}</span>
                    <span>{formatDateBR(m.movement_date)}</span>
                    {m.notes && <span className="text-muted-foreground">{m.notes}</span>}
                  </div>
                  <div className="font-semibold">R$ {Number(m.amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                </div>
              ))}
              {(!cashMovements || cashMovements.length === 0) && (
                <div className="py-3 text-sm text-muted-foreground">Nenhum movimento de caixa registrado.</div>
              )}
            </div>
          </CardContent>
        </Card>
          </TabsContent>

          <TabsContent value="historico">
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Histórico de Compras e Vendas</CardTitle>
            <CardDescription>Todas as operações</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {(operations || []).map((o) => (
                <div key={o.id} className="py-3 grid grid-cols-6 gap-3 items-center text-sm">
                  <div className="col-span-1">
                    <span className={`px-2 py-1 rounded ${String(o.type).toLowerCase() === 'buy' ? 'bg-chart-2/10 text-chart-2' : 'bg-destructive/10 text-destructive'}`}>{String(o.type).toLowerCase() === 'buy' ? 'Compra' : 'Venda'}</span>
                  </div>
                  <div className="col-span-1 font-semibold">{o.symbol}</div>
                  <div className="col-span-1">{formatDateBR(o.operation_date)}</div>
                  <div className="col-span-1">Qtd: {Number(o.quantity).toLocaleString('pt-BR', { maximumFractionDigits: 8 })}</div>
                  <div className="col-span-1">PU: R$ {Number(o.unit_price).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  <div className="col-span-1 font-semibold text-right">Total: R$ {Number(o.total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                </div>
              ))}
              {(!operations || operations.length === 0) && (
                <div className="py-3 text-sm text-muted-foreground">Nenhuma operação registrada.</div>
              )}
            </div>
          </CardContent>
        </Card>
          </TabsContent>

          <TabsContent value="ativos">
        <Card>
          <CardHeader>
            <CardTitle>Detalhes dos Ativos</CardTitle>
            <CardDescription>Informações completas de cada investimento</CardDescription>
            <div className="mt-4 relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou símbolo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-0 divide-y divide-border">
              {paginatedAssets.map(([assetId, data]: any) => {
                const isPositive = data.gainLossBRL >= 0
                const transactions = getAssetTransactions(assetId)
                const buys = transactions.filter((t) => t.type === "buy").length
                const sells = transactions.filter((t) => t.type === "sell").length

                return (
                  <div key={assetId} className="py-6 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-bold text-primary">{data.asset.symbol}</span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-lg">{data.asset.name}</h3>
                            <Badge variant="outline">
                              {data.asset.category === "crypto"
                                ? "Cripto"
                                : data.asset.category === "tesouro"
                                  ? "Tesouro"
                                  : data.asset.category === "acao"
                                    ? "Ação"
                                    : "Fundo"}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{data.asset.exchange}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold mb-1">
                          R$ {data.currentValueBRL.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </div>
                        <p
                          className={`flex items-center justify-end gap-1 font-medium ${isPositive ? "text-chart-2" : "text-destructive"}`}
                        >
                          {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                          {isPositive ? "+" : ""}
                          {data.gainLossBRL.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} (
                          {data.percentageChange.toFixed(2)}%)
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 bg-muted/50 rounded-lg">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Quantidade</p>
                        <p className="font-semibold">
                          {data.quantity.toLocaleString("pt-BR", { minimumFractionDigits: 8 })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Custo Médio</p>
                        <p className="font-semibold">
                          R$ {data.averageCost.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Total Investido</p>
                        <p className="font-semibold">
                          R$ {data.totalCostBRL.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Operações</p>
                        <p className="font-semibold">{buys + sells}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Compras/Vendas</p>
                        <p className="font-semibold">
                          {buys}/{sells}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <Link href={`/new-operation?type=buy&assetId=${assetId}`} className="inline-flex">
                        <Button variant="outline">Comprar</Button>
                      </Link>
                      <Link href={`/new-operation?type=sell&assetId=${assetId}`} className="inline-flex">
                        <Button variant="default" disabled={data.quantity <= 0}>Vender</Button>
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
            {assetCount > pageSize && (
              <div className="mt-4">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(e) => {
                          e.preventDefault()
                          setPage((p) => Math.max(1, p - 1))
                        }}
                      />
                    </PaginationItem>
                    {Array.from({ length: pageCount }, (_, i) => i + 1).map((pNum) => (
                      <PaginationItem key={pNum}>
                        <PaginationLink
                          href="#"
                          isActive={pNum === page}
                          onClick={(e) => {
                            e.preventDefault()
                            setPage(pNum)
                          }}
                        >
                          {pNum}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(e) => {
                          e.preventDefault()
                          setPage((p) => Math.min(pageCount, p + 1))
                        }}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </CardContent>
        </Card>
          </TabsContent>
        </Tabs>
      </main>
    </>
  )
}
