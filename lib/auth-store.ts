export interface User {
  id: string
  email: string
}

export interface Asset {
  id?: number
  user_id?: number
  name: string
  symbol: string
  category: string
  current_price: number
  currency?: string
  created_at?: string
}

export interface Operation {
  id?: number
  user_id?: number
  asset_id?: number
  type: string
  quantity: number
  unit_price: number
  total: number
  broker: string
  operation_date: string
  notes?: string
  created_at?: string
  symbol?: string
}

export interface ServerBackupData {
  version: string
  exportDate: string
  user: { email: string; userId: number }
  data: { assets: Asset[]; operations: Operation[] }
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const res = await fetch("/api/auth/me", { method: "GET", credentials: "include" })
    if (!res.ok) return null
    const data = await res.json()
    return data.user ?? null
  } catch {
    return null
  }
}

export async function registerUser(email: string, password: string, _name: string): Promise<{ success: boolean; message: string }> {
  if (password.length < 6) {
    return { success: false, message: "Senha deve ter no mínimo 6 caracteres" }
  }

  try {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    })

    if (res.ok) {
      return { success: true, message: "Usuário registrado com sucesso" }
    }

    const data = await res.json().catch(() => ({ error: "Erro ao registrar usuário" }))
    return { success: false, message: data.error || "Erro ao registrar usuário" }
  } catch (e) {
    return { success: false, message: "Erro de rede ao registrar" }
  }
}

export async function loginUser(
  email: string,
  password: string,
): Promise<{ success: boolean; message: string; user?: User }> {
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: "Email ou senha incorretos" }))
      return { success: false, message: data.error || "Email ou senha incorretos" }
    }

    const data = await res.json()
    const user: User = { id: String(data.userId), email: data.email }
    return { success: true, message: "Login realizado com sucesso", user }
  } catch (e) {
    return { success: false, message: "Erro de rede ao fazer login" }
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" })
  } catch {}
}

export async function exportUserData(): Promise<ServerBackupData | null> {
  try {
    const res = await fetch("/api/backup/export", { method: "GET", credentials: "include" })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function importUserData(backupData: ServerBackupData): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch("/api/backup/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(backupData),
    })

    if (res.ok) {
      return { success: true, message: "Dados importados com sucesso" }
    }

    const data = await res.json().catch(() => ({ error: "Erro ao importar dados" }))
    return { success: false, message: data.error || "Erro ao importar dados" }
  } catch {
    return { success: false, message: "Erro de rede ao importar dados" }
  }
}

export function downloadBackupFile(backupData: ServerBackupData, filename = "investhub-backup.json"): void {
  const dataStr = JSON.stringify(backupData, null, 2)
  const dataBlob = new Blob([dataStr], { type: "application/json" })
  const url = URL.createObjectURL(dataBlob)

  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function uploadBackupFile(file: File): Promise<{ success: boolean; data?: ServerBackupData; message: string }> {
  return new Promise((resolve) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        const backupData = JSON.parse(content) as BackupData
        resolve({ success: true, data: backupData, message: "Arquivo lido com sucesso" })
      } catch (error) {
        resolve({ success: false, message: "Erro ao ler arquivo JSON" })
      }
    }

    reader.onerror = () => {
      resolve({ success: false, message: "Erro ao carregar arquivo" })
    }

    reader.readAsText(file)
  })
}
