"use client"

import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TrendingUp, TrendingDown, Download, Filter } from "lucide-react"
import { loadPortfolio, type Transaction, type Asset } from "@/lib/investment-store"
import { useAuth } from "@/providers/auth-provider"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from "@/components/ui/pagination"

export default function Reports() {
  const { user, loading: authLoading } = useAuth()
  const [portfolio, setPortfolio] = useState<{ assets: Asset[]; transactions: Transaction[]; exchangeRates: Record<string, number> } | null>(null)

  const [transactions, setTransactions] = useState<(Transaction & { asset?: Asset })[]>([])
  const [filteredTransactions, setFilteredTransactions] = useState<(Transaction & { asset?: Asset })[]>([])
  const [page, setPage] = useState(1)
  const pageSize = 15

  const [filterType, setFilterType] = useState<"all" | "buy" | "sell">("all")
  const [filterAsset, setFilterAsset] = useState("all")
  const [filterStartDate, setFilterStartDate] = useState("")
  const [filterEndDate, setFilterEndDate] = useState("")
  const [filterExchange, setFilterExchange] = useState("all")

  useEffect(() => {
    if (!portfolio) return
    const enrichedTransactions = portfolio.transactions.map((tx) => ({
      ...tx,
      asset: portfolio.assets.find((a) => a.id === tx.assetId),
    }))
    setTransactions(enrichedTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()))
    setFilteredTransactions(
      enrichedTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    )
  }, [portfolio])

  const applyFilters = () => {
    let filtered = transactions

    if (filterType !== "all") {
      filtered = filtered.filter((t) => t.type === filterType)
    }

    if (filterAsset !== "all") {
      filtered = filtered.filter((t) => t.assetId === filterAsset)
    }

    if (filterExchange !== "all") {
      filtered = filtered.filter((t) => t.exchange === filterExchange)
    }

    if (filterStartDate) {
      filtered = filtered.filter((t) => new Date(t.date) >= new Date(filterStartDate))
    }

    if (filterEndDate) {
      filtered = filtered.filter((t) => new Date(t.date) <= new Date(filterEndDate))
    }

    setFilteredTransactions(filtered)
  }

  useEffect(() => {
    applyFilters()
    setPage(1)
  }, [filterType, filterAsset, filterStartDate, filterEndDate, filterExchange])

  useEffect(() => {
    ;(async () => {
      if (!user) {
        setPortfolio(null)
        return
      }
      const p = await loadPortfolio()
      setPortfolio(p)
    })()
  }, [user])

  const uniqueExchanges = [...new Set((portfolio?.transactions || []).map((t) => t.exchange))]

  // Calculate summary metrics
  const totalBuys = filteredTransactions
    .filter((t) => t.type === "buy")
    .reduce((sum, t) => sum + (t.totalValue + t.fees), 0)

  const totalSells = filteredTransactions
    .filter((t) => t.type === "sell")
    .reduce((sum, t) => sum + (t.totalValue - t.fees), 0)

  const totalFees = filteredTransactions.reduce((sum, t) => sum + t.fees, 0)

  const pageCount = Math.max(1, Math.ceil(filteredTransactions.length / pageSize))
  const startIndex = (page - 1) * pageSize
  const endIndex = startIndex + pageSize
  const paginatedTransactions = filteredTransactions.slice(startIndex, endIndex)

  const handleDownloadCSV = () => {
    const headers = ["Data", "Ativo", "Tipo", "Quantidade", "Preço Unitário", "Total", "Taxas", "Corretora", "Moeda"]
    const rows = filteredTransactions.map((t) => [
      new Date(t.date).toLocaleDateString("pt-BR"),
      t.asset?.name || "N/A",
      t.type === "buy" ? "Compra" : "Venda",
      t.quantity.toString(),
      t.unitPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
      t.totalValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
      t.fees.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
      t.exchange,
      t.currency,
    ])

    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n")

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `relatorio_operacoes_${new Date().toISOString().split("T")[0]}.csv`)
    link.click()
  }

  if (authLoading) {
    return (
      <>
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Relatórios</h1>
            <p className="text-muted-foreground">Carregando autenticação...</p>
          </div>
        </main>
      </>
    )
  }

  if (!user) {
    return (
      <>
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Relatórios</h1>
            <p className="text-muted-foreground">Entre na sua conta para ver dados reais.</p>
          </div>
        </main>
      </>
    )
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Relatórios</h1>
          <p className="text-muted-foreground">Análise detalhada de todas as operações</p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-chart-2" />
                Total em Compras
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                R$ {totalBuys.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {filteredTransactions.filter((t) => t.type === "buy").length} transações
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-chart-3" />
                Total em Vendas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                R$ {totalSells.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {filteredTransactions.filter((t) => t.type === "sell").length} transações
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total de Taxas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                R$ {totalFees.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{filteredTransactions.length} operações</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filtros
            </CardTitle>
            <CardDescription>Refine sua busca por operações</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-5">
              <div className="space-y-2">
                <label className="text-sm font-medium">Tipo de Operação</label>
                <Select value={filterType} onValueChange={(v) => setFilterType(v as "all" | "buy" | "sell")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="buy">Compra</SelectItem>
                    <SelectItem value="sell">Venda</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Ativo</label>
                <Select value={filterAsset} onValueChange={setFilterAsset}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {(portfolio?.assets || []).map((asset) => (
                      <SelectItem key={asset.id} value={asset.id}>
                        {asset.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Corretora</label>
                <Select value={filterExchange} onValueChange={setFilterExchange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {uniqueExchanges.map((exchange) => (
                      <SelectItem key={exchange} value={exchange}>
                        {exchange}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Data Início</label>
                <Input type="date" lang="pt-BR" value={filterStartDate} onChange={(e) => setFilterStartDate(e.target.value)} />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Data Fim</label>
                <Input type="date" lang="pt-BR" value={filterEndDate} onChange={(e) => setFilterEndDate(e.target.value)} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transactions Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Operações</CardTitle>
              <CardDescription>
                {filteredTransactions.length} operações encontradas
                {filteredTransactions.length > 0 && " • "}
                {filteredTransactions.length > 0 && `Mostrando ${startIndex + 1}–${Math.min(endIndex, filteredTransactions.length)}`}
              </CardDescription>
            </div>
            <Button onClick={handleDownloadCSV} variant="outline" className="gap-2 bg-transparent">
              <Download className="w-4 h-4" />
              Exportar CSV
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-0 divide-y divide-border overflow-x-auto">
              {filteredTransactions.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  Nenhuma operação encontrada com os filtros selecionados
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 border-b border-border">
                    <tr>
                      <th className="text-left py-3 px-4 font-medium">Data</th>
                      <th className="text-left py-3 px-4 font-medium">Ativo</th>
                      <th className="text-left py-3 px-4 font-medium">Tipo</th>
                      <th className="text-right py-3 px-4 font-medium">Quantidade</th>
                      <th className="text-right py-3 px-4 font-medium">Preço</th>
                      <th className="text-right py-3 px-4 font-medium">Total</th>
                      <th className="text-right py-3 px-4 font-medium">Taxas</th>
                      <th className="text-left py-3 px-4 font-medium">Corretora</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTransactions.map((transaction) => (
                      <tr key={transaction.id} className="hover:bg-muted/50 transition-colors">
                        <td className="py-3 px-4">{new Date(transaction.date).toLocaleDateString("pt-BR")}</td>
                        <td className="py-3 px-4">
                          <div>
                            <p className="font-medium">{transaction.asset?.name}</p>
                            <p className="text-xs text-muted-foreground">{transaction.asset?.symbol}</p>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={transaction.type === "buy" ? "default" : "secondary"}>
                            {transaction.type === "buy" ? "Compra" : "Venda"}
                          </Badge>
                        </td>
                        <td className="text-right py-3 px-4">
                          {transaction.quantity.toLocaleString("pt-BR", { minimumFractionDigits: 8 })}
                        </td>
                        <td className="text-right py-3 px-4">
                          {transaction.currency}{" "}
                          {transaction.unitPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-right py-3 px-4">
                          {transaction.currency}{" "}
                          {transaction.totalValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-right py-3 px-4">
                          {transaction.currency}{" "}
                          {transaction.fees.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4">{transaction.exchange}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {filteredTransactions.length > pageSize && (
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
      </main>
    </>
  )
}
