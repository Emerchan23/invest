"use client"

import type React from "react"
import { useState, useEffect, Suspense, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupText, InputGroupInput } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react"
import { fetchAssets, createAsset, createOperation, syncPrices, fetchBrokers, createBroker } from "@/lib/api-client"
import { useAuth } from "@/providers/auth-provider"
import { loadPortfolio, calculatePortfolioMetrics } from "@/lib/investment-store"

export default function NewOperation() {
  const router = useRouter()
  const { user } = useAuth()
  const [assets, setAssets] = useState<any[]>([])
  const [ownedAssets, setOwnedAssets] = useState<any[]>([])
  const [operationType, setOperationType] = useState<"buy" | "sell">("buy")
  const [showNewAsset, setShowNewAsset] = useState(false)

  // New Asset Form
  const [newAssetName, setNewAssetName] = useState("")
  const [newAssetSymbol, setNewAssetSymbol] = useState("")
  const [newAssetCategory, setNewAssetCategory] = useState("crypto")
  const [newAssetPrice, setNewAssetPrice] = useState("")
  const [newAssetAutoInfo, setNewAssetAutoInfo] = useState<string>("")
  const [newAssetAutoError, setNewAssetAutoError] = useState<string>("")
  const autoFillDebounce = useRef<any>(null)

  // Transaction Form
  const [selectedAssetId, setSelectedAssetId] = useState("")
  const [quantity, setQuantity] = useState("")
  const [unitPrice, setUnitPrice] = useState("")
  const formatDateBR = (d: Date) => {
    const dd = String(d.getDate()).padStart(2, "0")
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const yyyy = d.getFullYear()
    return `${dd}/${mm}/${yyyy}`
  }
  const parseDateBRToISO = (s: string) => {
    const m = /^\s*(\d{1,2})[\/](\d{1,2})[\/](\d{4})\s*$/.exec(s || "")
    if (!m) return ""
    const dd = Number(m[1])
    const mm = Number(m[2])
    const yyyy = Number(m[3])
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return ""
    const dt = new Date(yyyy, mm - 1, dd)
    if (Number.isNaN(dt.getTime())) return ""
    return dt.toISOString().split("T")[0]
  }
  const [dateBr, setDateBr] = useState(formatDateBR(new Date()))
  const [broker, setBroker] = useState("")
  const [brokers, setBrokers] = useState<any[]>([])
  const [showNewBroker, setShowNewBroker] = useState(false)
  const [newBrokerName, setNewBrokerName] = useState("")
  const [loading, setLoading] = useState(false)
  const [syncingPrice, setSyncingPrice] = useState(false)
  const [availableQty, setAvailableQty] = useState<number | null>(null)

  const parseBRLToFloat = (raw: string) => {
    if (!raw) return NaN
    const cleaned = raw.replace(/[^0-9.,]/g, "")
    if (!cleaned) return NaN
    const lastComma = cleaned.lastIndexOf(",")
    const lastDot = cleaned.lastIndexOf(".")
    const sepIndex = Math.max(lastComma, lastDot)
    if (sepIndex === -1) {
      return Number.parseFloat(cleaned)
    }
    const intPart = cleaned.slice(0, sepIndex).replace(/[.,]/g, "")
    const fracPart = cleaned.slice(sepIndex + 1)
    const normalized = `${intPart}.${fracPart}`
    return Number.parseFloat(normalized)
  }

  const formatBRL = (raw: string) => {
    const num = parseBRLToFloat(raw)
    if (Number.isNaN(num)) return ""
    return new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num)
  }

  const unformatBRL = (formatted: string) => {
    if (!formatted) return ""
    const cleaned = formatted.replace(/[^0-9.,]/g, "")
    const lastComma = cleaned.lastIndexOf(",")
    const lastDot = cleaned.lastIndexOf(".")
    const sepIndex = Math.max(lastComma, lastDot)
    if (sepIndex === -1) return cleaned
    const intPart = cleaned.slice(0, sepIndex).replace(/[.,]/g, "")
    const fracPart = cleaned.slice(sepIndex + 1)
    return `${intPart}${fracPart ? "." + fracPart : ""}`
  }

  useEffect(() => {
    const loadAssets = async () => {
      if (!user) return
      try {
        const response = await fetchAssets()
        setAssets(response.assets || [])
        try {
          const portfolio = await loadPortfolio()
          const metrics = calculatePortfolioMetrics(portfolio)
          const ids = Object.keys(metrics.assetMetrics)
          const setOwned = (response.assets || []).filter((a: any) => ids.includes(String(a.id)))
          setOwnedAssets(setOwned)
        } catch {}
        try {
          const r = await fetchBrokers()
          setBrokers(r.brokers || [])
        } catch {}
      } catch (error) {
        console.error("Erro ao carregar ativos:", error)
      }
    }

    loadAssets()
  }, [user])

  useEffect(() => {
    const sp = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "")
    const typeParam = sp.get("type")
    const assetIdParam = sp.get("assetId")
    if (typeParam === "sell" || typeParam === "buy") {
      setOperationType(typeParam)
    }
    if (assetIdParam) {
      setSelectedAssetId(assetIdParam)
    }
  }, [])

  useEffect(() => {
    if (!selectedAssetId) return
    const a = assets.find((x) => x.id?.toString() === selectedAssetId)
    if (a && typeof a.current_price === "number") {
      setUnitPrice(formatBRL(String(a.current_price)))
    }
  }, [selectedAssetId, assets])

  useEffect(() => {
    const run = async () => {
      if (!selectedAssetId) {
        setAvailableQty(null)
        return
      }
      try {
        const portfolio = await loadPortfolio()
        const metrics = calculatePortfolioMetrics(portfolio)
        const q = metrics.assetMetrics[selectedAssetId]?.quantity ?? 0
        setAvailableQty(q)
      } catch {
        setAvailableQty(null)
      }
    }
    run()
  }, [selectedAssetId])

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newAssetName || !newAssetSymbol || !newAssetPrice) return

    setLoading(true)
    try {
      const response = await createAsset(
        newAssetName,
        newAssetSymbol.toUpperCase(),
        newAssetCategory,
        parseBRLToFloat(newAssetPrice),
      )

      // Recarregar ativos
      const assetsResponse = await fetchAssets()
      setAssets(assetsResponse.assets || [])

      setSelectedAssetId(response.assetId.toString())
      setShowNewAsset(false)
      setNewAssetName("")
      setNewAssetSymbol("")
      setNewAssetPrice("")
    } catch (error: any) {
      console.error("Erro ao criar ativo:", error)
    } finally {
      setLoading(false)
    }
  }

  const tryAutoFillCrypto = async (symbol: string) => {
    const s = (symbol || "").trim().toUpperCase()
    if (!s || newAssetCategory !== "crypto") return
    try {
      const r = await fetch(`/api/prices/lookup?symbol=${encodeURIComponent(s)}`, { credentials: "include" })
      if (!r.ok) {
        setNewAssetAutoInfo("")
        setNewAssetAutoError("Símbolo não encontrado")
        return
      }
      const data = await r.json()
      if (data?.price_brl) {
        setNewAssetPrice(new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(data.price_brl))
        if (data?.name) setNewAssetName(data.name)
        setNewAssetAutoInfo(`Cotado automaticamente via CoinGecko`)
        setNewAssetAutoError("")
      }
    } catch {}
  }

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAssetId || !quantity || !unitPrice || !broker) return

    setLoading(true)
    try {
      await createOperation(
        Number.parseInt(selectedAssetId),
        operationType,
        Number.parseFloat(quantity),
        parseBRLToFloat(unitPrice),
        broker,
        parseDateBRToISO(dateBr) || new Date().toISOString().split("T")[0],
      )

      // Limpar formulário
      setSelectedAssetId("")
      setQuantity("")
      setUnitPrice("")
      setBroker("")
      setDateBr(formatDateBR(new Date()))

      router.push("/portfolio")
    } catch (error: any) {
      console.error("Erro ao registrar operação:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Suspense fallback={null}>
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Nova Operação</h1>
            <p className="text-muted-foreground">Registre uma compra ou venda de ativos</p>
          </div>
          <Link href="/portfolio">
            <Button variant="outline">Voltar para Carteira</Button>
          </Link>
        </div>

        <Tabs value={operationType} onValueChange={(v) => setOperationType(v as "buy" | "sell")} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="buy" className="gap-2">
              <ArrowDownLeft className="w-4 h-4" />
              Compra
            </TabsTrigger>
            <TabsTrigger value="sell" className="gap-2">
              <ArrowUpRight className="w-4 h-4" />
              Venda
            </TabsTrigger>
          </TabsList>

          <TabsContent value={operationType} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Informações da Operação</CardTitle>
                <CardDescription>Preencha os detalhes da transação</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddTransaction} className="space-y-6">
                  {/* Asset Selection */}
                  <div className="space-y-2">
                    <Label htmlFor="asset">Ativo</Label>
                    <div className="flex gap-2">
                      <Select value={selectedAssetId} onValueChange={setSelectedAssetId}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Selecione um ativo" />
                        </SelectTrigger>
                        <SelectContent>
                          {(operationType === "sell" ? ownedAssets : assets).map((asset) => (
                            <SelectItem key={asset.id} value={asset.id.toString()}>
                              {asset.name} ({asset.symbol})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowNewAsset(!showNewAsset)}
                        className="gap-2"
                        disabled={loading || syncingPrice}
                      >
                        <Plus className="w-4 h-4" />
                        Novo
                      </Button>
                    </div>
                    {selectedAssetId && (
                      <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                        <span>
                          Preço atual: R$ {(() => {
                            const a = assets.find((x) => x.id?.toString() === selectedAssetId)
                            const p = a?.current_price || 0
                            return Number(p).toLocaleString("pt-BR", { minimumFractionDigits: 2 })
                          })()}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            setSyncingPrice(true)
                            try {
                              await syncPrices()
                              const response = await fetchAssets()
                              setAssets(response.assets || [])
                              try {
                                const portfolio = await loadPortfolio()
                                const metrics = calculatePortfolioMetrics(portfolio)
                                const ids = Object.keys(metrics.assetMetrics)
                                const setOwned = (response.assets || []).filter((a: any) => ids.includes(String(a.id)))
                                setOwnedAssets(setOwned)
                              } catch {}
                            } catch (err) {
                              console.error("Falha ao sincronizar preços", err)
                            } finally {
                              setSyncingPrice(false)
                            }
                          }}
                          disabled={syncingPrice || loading}
                        >
                          {syncingPrice ? "Atualizando..." : "Atualizar preço"}
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* New Asset Form */}
                  {showNewAsset && (
                    <div className="space-y-4 p-4 border border-dashed border-border rounded-lg bg-muted/50">
                      <h3 className="font-medium">Novo Ativo</h3>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="assetName">Nome</Label>
                          <Input
                            id="assetName"
                            placeholder="ex: Bitcoin"
                            value={newAssetName}
                            onChange={(e) => setNewAssetName(e.target.value)}
                            disabled={loading}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="assetSymbol">Símbolo</Label>
                          <Input
                            id="assetSymbol"
                            placeholder="ex: BTC"
                            value={newAssetSymbol}
                            onChange={async (e) => {
                              const v = e.target.value.toUpperCase()
                              setNewAssetSymbol(v)
                              if (autoFillDebounce.current) clearTimeout(autoFillDebounce.current)
                              if (v.length >= 2) autoFillDebounce.current = setTimeout(() => { tryAutoFillCrypto(v) }, 400)
                            }}
                            disabled={loading}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="assetCategory">Categoria</Label>
                          <Select value={newAssetCategory} onValueChange={setNewAssetCategory}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="crypto">Criptomoeda</SelectItem>
                              <SelectItem value="tesouro">Tesouro Direto</SelectItem>
                              <SelectItem value="acao">Ação</SelectItem>
                              <SelectItem value="fundo">Fundo</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="assetPrice">Preço Atual</Label>
                          <InputGroup>
                            <InputGroupAddon>
                              <InputGroupText>R$</InputGroupText>
                            </InputGroupAddon>
                            <InputGroupInput
                              id="assetPrice"
                              inputMode="decimal"
                              placeholder="0,00"
                              value={newAssetPrice}
                              onChange={(e) => setNewAssetPrice(e.target.value)}
                              onBlur={() => setNewAssetPrice(formatBRL(newAssetPrice))}
                              onFocus={() => setNewAssetPrice(unformatBRL(newAssetPrice))}
                              disabled={loading}
                            />
                          </InputGroup>
                        </div>
                      </div>

                      {newAssetAutoInfo && (
                        <p className="text-xs text-muted-foreground">{newAssetAutoInfo}</p>
                      )}
                      {newAssetAutoError && (
                        <p className="text-xs text-destructive">{newAssetAutoError}</p>
                      )}

                      <Button type="button" onClick={handleAddAsset} className="w-full" disabled={loading}>
                        {loading ? "Criando..." : "Criar Ativo"}
                      </Button>
                    </div>
                  )}

                  <div className="border-t border-border pt-6 space-y-6">
                    {/* Transaction Details */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="date">Data</Label>
                        <Input
                          id="date"
                          inputMode="numeric"
                          placeholder="dd/mm/aaaa"
                          value={dateBr}
                          onChange={(e) => setDateBr(e.target.value)}
                          onBlur={(e) => {
                            const iso = parseDateBRToISO(e.target.value)
                            setDateBr(iso ? formatDateBR(new Date(iso)) : dateBr)
                          }}
                          disabled={loading}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="broker">Corretora/Exchange</Label>
                        <div className="flex gap-2">
                          <Select value={broker} onValueChange={setBroker}>
                            <SelectTrigger className="flex-1">
                              <SelectValue placeholder="Selecione" />
                            </SelectTrigger>
                            <SelectContent>
                              {brokers.map((b) => (
                                <SelectItem key={b.id} value={b.name}>{b.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button type="button" variant="outline" onClick={() => setShowNewBroker(!showNewBroker)} className="whitespace-nowrap">+ Nova</Button>
                        </div>
                        {showNewBroker && (
                          <div className="mt-2 flex gap-2">
                            <Input placeholder="Nome da corretora" value={newBrokerName} onChange={(e) => setNewBrokerName(e.target.value)} />
                            <Button type="button" onClick={async () => {
                              if (!newBrokerName.trim()) return
                              try {
                                const r = await createBroker(newBrokerName.trim())
                                const list = await fetchBrokers()
                                setBrokers(list.brokers || [])
                                setBroker(r.broker?.name || newBrokerName.trim())
                                setNewBrokerName("")
                                setShowNewBroker(false)
                              } catch {}
                            }}>Salvar</Button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="quantity">Quantidade</Label>
                        <Input
                          id="quantity"
                          type="number"
                          step="0.00000001"
                          placeholder="0.00"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          disabled={loading}
                        />
                        {operationType === "sell" && selectedAssetId && typeof availableQty === "number" && (
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>
                              Em carteira: {availableQty.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 8 })}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setQuantity(String(availableQty))}
                              disabled={loading || availableQty <= 0}
                            >
                              Vender tudo
                            </Button>
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="unitPrice">Preço Unitário</Label>
                        <InputGroup>
                          <InputGroupAddon>
                            <InputGroupText>R$</InputGroupText>
                          </InputGroupAddon>
                          <InputGroupInput
                            id="unitPrice"
                            inputMode="decimal"
                            placeholder="0,00"
                            value={unitPrice}
                            onChange={(e) => setUnitPrice(e.target.value)}
                            onBlur={() => setUnitPrice(formatBRL(unitPrice))}
                            onFocus={() => setUnitPrice(unformatBRL(unitPrice))}
                            disabled={loading}
                          />
                        </InputGroup>
                      </div>
                    </div>

                    {quantity && unitPrice && (
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Total da operação</p>
                        <p className="text-2xl font-bold">
                          R${" "}
                          {(Number.parseFloat(quantity) * parseBRLToFloat(unitPrice)).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                    )}

                    <Button type="submit" className="w-full" size="lg" disabled={loading}>
                      {loading ? "Registrando..." : operationType === "buy" ? "Registrar Compra" : "Registrar Venda"}
                    </Button>
                    {operationType === "sell" && (ownedAssets.length === 0) && (
                      <p className="text-xs text-muted-foreground text-center">Você não possui ativos com quantidade em carteira para vender.</p>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </Suspense>
  )
}
