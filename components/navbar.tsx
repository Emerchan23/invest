"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { TrendingUp, Plus, LogOut, ChevronDown } from "lucide-react"
import { useRouter } from "next/navigation"
import { logout } from "@/lib/api-client"
import { useAuth } from "@/providers/auth-provider"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function Navbar() {
  const router = useRouter()
  const { user, loading } = useAuth()

  const handleLogout = async () => {
    await logout()
    router.push("/login")
  }

  if (loading) return null

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-card shadow-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg">InvestHub</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            <Link href="/">
              <Button variant="ghost" size="sm">
                Dashboard
              </Button>
            </Link>
            <Link href="/portfolio">
              <Button variant="ghost" size="sm">
                Carteira
              </Button>
            </Link>
            <Link href="/analytics">
              <Button variant="ghost" size="sm">
                Análise
              </Button>
            </Link>
            <Link href="/reports">
              <Button variant="ghost" size="sm">
                Relatórios
              </Button>
            </Link>
            <Link href="/recommendations">
              <Button variant="ghost" size="sm">
                Recomendações
              </Button>
            </Link>
            <Link href="/settings">
              <Button variant="ghost" size="sm">
                Configurações
              </Button>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/new-operation">
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                Nova Operação
              </Button>
            </Link>

            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold">
                      {user.email.charAt(0).toUpperCase()}
                    </div>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-semibold">{user.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className="cursor-pointer gap-2">
                      Configurações
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="gap-2 cursor-pointer text-destructive">
                    <LogOut className="w-4 h-4" />
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
