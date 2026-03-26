/**
 * NavigationSidebar Component - Shared navigation sidebar for all pages
 */
"use client"

import React from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  Home,
  Network,
  Sparkles,
  LayoutDashboard,
  BarChart,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface NavigationSidebarProps {
  actions?: React.ReactNode
  children?: React.ReactNode
}

interface NavItem {
  title: string
  url: string
  icon: React.ComponentType<{ className?: string }>
}

const mainNavItems: NavItem[] = [
  {
    title: 'Home',
    url: '/',
    icon: Home,
  },
  {
    title: 'Dashboard',
    url: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    title: 'Graph Demo',
    url: '/graph-demo',
    icon: Network,
  },
  {
    title: 'Plan Mode',
    url: '/plan-mode',
    icon: Sparkles,
  },
]

const analyticsNavItems: NavItem[] = [
  {
    title: 'Analytics',
    url: '/analytics',
    icon: BarChart,
  },
  {
    title: 'Settings',
    url: '/settings',
    icon: Settings,
  },
]

export function AppSidebar({ actions, children }: NavigationSidebarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = React.useState(false)

  const isRouteActive = (path: string) => {
    if (path === '/') {
      return pathname === '/'
    }
    return pathname?.startsWith(path)
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside
        className={cn(
          "flex flex-col border-r border-gray-200 bg-white transition-all duration-300 shrink-0 overflow-hidden",
          isCollapsed ? "w-16" : "w-64"
        )}
      >
        {/* Header */}
        <div className="flex h-16 items-center justify-between border-b border-gray-200 px-4 shrink-0 overflow-hidden">
          {!isCollapsed && (
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 shrink-0">
                <Network className="h-4 w-4 text-white" />
              </div>
              <div className="min-w-0 overflow-hidden">
                <h1 className="text-sm font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent whitespace-nowrap">
                  IR4LLM
                </h1>
                <p className="text-[10px] text-gray-500 whitespace-nowrap">Information Retrieval</p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="ml-auto h-8 w-8 p-0 shrink-0"
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 overflow-hidden">
          <div className="space-y-1 overflow-hidden">
            {!isCollapsed && (
              <p className="px-2 text-xs font-semibold text-gray-500 mb-2 mt-2 whitespace-nowrap overflow-hidden text-ellipsis">Main</p>
            )}
            {mainNavItems.map((item) => (
              <Button
                key={item.title}
                variant="ghost"
                onClick={() => router.push(item.url)}
                className={cn(
                  "w-full justify-start",
                  isRouteActive(item.url)
                    ? "bg-blue-50 text-blue-600 hover:bg-blue-100"
                    : "hover:bg-gray-100"
                )}
              >
                <item.icon className={cn("h-4 w-4", !isCollapsed && "mr-2 shrink-0")} />
                {!isCollapsed && <span className="whitespace-nowrap overflow-hidden text-ellipsis">{item.title}</span>}
              </Button>
            ))}

            {!isCollapsed && (
              <p className="px-2 text-xs font-semibold text-gray-500 mb-2 mt-4 whitespace-nowrap overflow-hidden text-ellipsis">Tools</p>
            )}
            {analyticsNavItems.map((item) => (
              <Button
                key={item.title}
                variant="ghost"
                onClick={() => router.push(item.url)}
                className={cn(
                  "w-full justify-start",
                  isRouteActive(item.url)
                    ? "bg-blue-50 text-blue-600 hover:bg-blue-100"
                    : "hover:bg-gray-100"
                )}
              >
                <item.icon className={cn("h-4 w-4", !isCollapsed && "mr-2 shrink-0")} />
                {!isCollapsed && <span className="whitespace-nowrap overflow-hidden text-ellipsis">{item.title}</span>}
              </Button>
            ))}
          </div>

          {actions && !isCollapsed && (
            <div className="mt-6 overflow-hidden">
              <p className="px-2 text-xs font-semibold text-gray-500 mb-2 whitespace-nowrap overflow-hidden text-ellipsis">Actions</p>
              <div className="px-2 overflow-hidden">{actions}</div>
            </div>
          )}
        </nav>

        {/* Footer */}
        <div className="border-t border-gray-200 p-2 shrink-0 overflow-hidden">
          {!isCollapsed && (
            <p className="px-2 text-xs text-gray-500 text-center whitespace-nowrap overflow-hidden text-ellipsis">© 2026 IR4LLM</p>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        {children}
      </main>
    </div>
  )
}
