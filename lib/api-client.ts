// Client para comunicação com as APIs backend

export async function apiCall<T = any>(method: string, endpoint: string, body?: any): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  let response: Response
  try {
    response = await fetch(endpoint, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      credentials: "include",
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timeout)
  }

  if (!response.ok) {
    let errorData: any = {}
    try {
      errorData = await response.json()
    } catch {}
    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("auth:unauthorized"))
    }
    const msg = errorData?.error || "Erro na requisição"
    const err: any = new Error(msg)
    err.status = response.status
    throw err
  }

  return response.json()
}

export async function login(email: string, password: string): Promise<{ message: string } & { userId?: number; email?: string }> {
  return apiCall("POST", "/api/auth/login", { email, password })
}

export async function register(email: string, password: string): Promise<{ message: string }> {
  return apiCall("POST", "/api/auth/register", { email, password })
}

export async function logout(): Promise<{ message?: string }> {
  return apiCall("POST", "/api/auth/logout", {})
}

export async function getCurrentUser(): Promise<{ user: { id: number; email: string } } | null> {
  try {
    return await apiCall<{ user: { id: number; email: string } }>("GET", "/api/auth/me")
  } catch {
    return null
  }
}

export async function fetchAssets(): Promise<{ assets: any[] }> {
  return apiCall<{ assets: any[] }>("GET", "/api/assets")
}

export async function createAsset(name: string, symbol: string, category: string, current_price: number): Promise<{ message: string; assetId: number }> {
  return apiCall<{ message: string; assetId: number }>("POST", "/api/assets", { name, symbol, category, current_price, currency: "BRL" })
}

export async function fetchOperations(): Promise<{ operations: any[] }> {
  return apiCall<{ operations: any[] }>("GET", "/api/operations")
}

export async function createOperation(
  asset_id: number,
  type: string,
  quantity: number,
  unit_price: number,
  broker: string,
  operation_date: string,
  notes?: string,
) {
  return apiCall<{ message: string; operationId: number }>("POST", "/api/operations", {
    asset_id,
    type,
    quantity,
    unit_price,
    broker,
    operation_date,
    notes,
  })
}

export async function exportBackup(): Promise<any> {
  return apiCall("GET", "/api/backup/export")
}

export async function importBackup(backupData: any): Promise<{ message: string }> {
  return apiCall<{ message: string }>("POST", "/api/backup/import", backupData)
}

export async function syncPrices(): Promise<{ updated: number; assets: any[] }> {
  return apiCall<{ updated: number; assets: any[] }>("GET", "/api/prices/sync")
}

export async function fetchCash(): Promise<{ balance_brl: number; movements: any[] }> {
  return apiCall<{ balance_brl: number; movements: any[] }>("GET", "/api/cash")
}

export async function createCashMovement(type: "deposit" | "withdraw", amount: number, movement_date: string, notes?: string): Promise<{ message: string; movementId: number }> {
  return apiCall<{ message: string; movementId: number }>("POST", "/api/cash", { type, amount, movement_date, notes })
}

export async function fetchBrokers(): Promise<{ brokers: any[] }> {
  return apiCall<{ brokers: any[] }>("GET", "/api/brokers")
}

export async function createBroker(name: string): Promise<{ message: string; broker: any }> {
  return apiCall<{ message: string; broker: any }>("POST", "/api/brokers", { name })
}
