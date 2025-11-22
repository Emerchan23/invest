"use client"

import type React from "react"
import { useEffect, useState, createContext, useContext } from "react"
import { useRouter, usePathname } from "next/navigation"
import { getCurrentUser } from "@/lib/api-client"

interface User {
  id: number
  email: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true })

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const publicRoutes = ["/login"]

  useEffect(() => {
    const initializeApp = async () => {
      try {
        const initResponse = await fetch("/api/init")
        if (initResponse.ok) {
          console.log("[v0] Banco de dados inicializado")
        }

        const response = await getCurrentUser()
        if (response?.user) {
          setUser(response.user)
        } else {
          setUser(null)
        }
      } catch (error) {
        console.error("[v0] Erro ao inicializar app:", error)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    initializeApp()
  }, [])

  useEffect(() => {
    const handler = () => {
      setUser(null)
      router.replace("/login")
    }
    window.addEventListener("auth:unauthorized", handler)
    return () => window.removeEventListener("auth:unauthorized", handler)
  }, [router])

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as User | undefined
      if (detail) {
        setUser(detail)
      } else {
        getCurrentUser().then((r) => setUser(r?.user ?? null))
      }
    }
    window.addEventListener("auth:authorized", handler as EventListener)
    return () => window.removeEventListener("auth:authorized", handler as EventListener)
  }, [])

  useEffect(() => {
    if (!loading) {
      const isPublicRoute = publicRoutes.includes(pathname)

      if (!user && !isPublicRoute) {
        router.replace("/login")
      } else if (user && isPublicRoute) {
        router.replace("/")
      }
    }
  }, [user, loading, pathname, router])

  return <AuthContext.Provider value={{ user, loading }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
