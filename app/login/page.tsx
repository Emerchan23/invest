"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TrendingUp, AlertCircle, CheckCircle, Info } from "lucide-react"
import { login, register, getCurrentUser } from "@/lib/api-client"
import Link from "next/link"

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<"login" | "register">("login")
  const [formData, setFormData] = useState({ email: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      if (mode === "login") {
        await login(formData.email, formData.password)
      } else {
        await register(formData.email, formData.password)
      }

      const me = await getCurrentUser()
      if (me?.user) {
        setMessage({ type: "success", text: "Sucesso!" })
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("auth:authorized", { detail: me.user }))
        }
        router.push("/")
      } else {
        setMessage({ type: "error", text: "Falha ao autenticar. Verifique cookies do site." })
      }
    } catch (error: any) {
      setMessage({ type: "error", text: error.message || "Erro ao processar requisição" })
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center px-4">
      <Card className="w-full max-w-md border-2 border-primary/20">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-2xl">InvestHub</CardTitle>
          <CardDescription>
            {mode === "login" ? "Acesse sua carteira de investimentos" : "Crie sua conta e comece a investir"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {mode === "login" && (
            <div className="mb-4 p-3 rounded-lg bg-chart-2/10 border border-chart-2/20 flex gap-2 text-sm">
              <Info className="w-4 h-4 text-chart-2 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-chart-2">Teste com dados reais:</p>
                <p className="text-chart-2/80 text-xs mt-1">
                  Email: <code className="bg-white/50 px-1 rounded">demo@test.com</code>
                </p>
                <p className="text-chart-2/80 text-xs">
                  Senha: <code className="bg-white/50 px-1 rounded">senha123</code>
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Email</label>
              <Input
                type="email"
                name="email"
                placeholder="seu@email.com"
                value={formData.email}
                onChange={handleInputChange}
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Senha</label>
              <Input
                type="password"
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleInputChange}
                required
                disabled={loading}
                minLength={6}
              />
              {mode === "register" && <p className="text-xs text-muted-foreground mt-1">Mínimo 6 caracteres</p>}
            </div>

            {message && (
              <div
                className={`p-3 rounded-lg flex items-center gap-2 text-sm ${
                  message.type === "success"
                    ? "bg-chart-2/10 text-chart-2 border border-chart-2/20"
                    : "bg-destructive/10 text-destructive border border-destructive/20"
                }`}
              >
                {message.type === "success" ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {message.text}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Processando..." : mode === "login" ? "Entrar" : "Criar Conta"}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-border text-center">
            <p className="text-sm text-muted-foreground mb-2">
              {mode === "login" ? "Não tem conta?" : "Já tem uma conta?"}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="w-full bg-transparent"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login")
                setMessage(null)
                setFormData({ email: "", password: "" })
              }}
              disabled={loading}
            >
              {mode === "login" ? "Registre-se agora" : "Volte ao login"}
            </Button>
          </div>

          {mode === "login" && (
            <Link href="/">
              <Button variant="ghost" size="sm" className="w-full mt-4">
                Continuar sem login (Demo)
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
