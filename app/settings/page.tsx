"use client"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Download, Upload, AlertCircle, CheckCircle } from "lucide-react"
import {
  exportUserData,
  downloadBackupFile,
  uploadBackupFile,
  importUserData,
  logoutUser,
  getCurrentUser,
  type User,
} from "@/lib/auth-store"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"

export default function SettingsPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [currentUser, setCurrentUser] = useState<User | null>(null)

  useEffect(() => {
    ;(async () => {
      const u = await getCurrentUser()
      setCurrentUser(u)
    })()
  }, [])

  const handleExport = async () => {
    setLoading(true)
    try {
      const backupData = await exportUserData()
      if (!backupData) {
        setMessage({ type: "error", text: "Não foi possível gerar backup" })
      } else {
        const timestamp = new Date().toISOString().split("T")[0]
        downloadBackupFile(backupData, `investhub-backup-${timestamp}.json`)
        setMessage({ type: "success", text: "Backup exportado com sucesso" })
      }
    } catch (error) {
      setMessage({ type: "error", text: "Erro ao exportar backup" })
    }
    setLoading(false)
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setLoading(true)
    try {
      const result = await uploadBackupFile(file)
      if (result.success && result.data) {
        const importResult = await importUserData(result.data)
        if (importResult.success) {
          setMessage({ type: "success", text: importResult.message })
          setTimeout(() => {
            window.location.reload()
          }, 1500)
        } else {
          setMessage({ type: "error", text: importResult.message })
        }
      } else {
        setMessage({ type: "error", text: result.message })
      }
    } catch (error) {
      setMessage({ type: "error", text: "Erro ao importar arquivo" })
    }
    setLoading(false)
    e.target.value = ""
  }

  const handleLogout = () => {
    logoutUser()
    router.push("/login")
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Configurações</h1>
            <p className="text-muted-foreground">Gerencie suas preferências e dados</p>
          </div>
          <Button variant="outline" className="bg-transparent" onClick={() => router.back()}>
            Voltar
          </Button>
        </div>

        {message && (
          <Alert className="mb-6" variant={message.type === "error" ? "destructive" : "default"}>
            <div className="flex items-center gap-2">
              {message.type === "success" ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <AlertDescription>{message.text}</AlertDescription>
            </div>
          </Alert>
        )}

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Perfil</CardTitle>
              <CardDescription>Informações da sua conta</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{currentUser?.email || "demo@example.com"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Usuário</p>
                <p className="font-medium">{currentUser ? currentUser.email.split('@')[0] : "Usuário Demo"}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Backup de Dados</CardTitle>
              <CardDescription>Exporte ou importe sua carteira de investimentos</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-4">
                  Você pode fazer backup de toda sua carteira e operações em um arquivo JSON, ou importar um backup
                  anterior.
                </p>
                <div className="flex gap-2 flex-col sm:flex-row">
                  <Button onClick={handleExport} disabled={loading} className="flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Exportar Backup
                  </Button>
                  <Button
                    onClick={handleImportClick}
                    disabled={loading}
                    variant="outline"
                    className="flex items-center gap-2 bg-transparent"
                  >
                    <Upload className="w-4 h-4" />
                    Importar Backup
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleFileSelected}
                    className="hidden"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sair da Conta</CardTitle>
              <CardDescription>Encerre sua sessão</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={handleLogout} variant="destructive">
                Fazer Logout
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  )
}
