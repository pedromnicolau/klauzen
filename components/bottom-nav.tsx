
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Dumbbell, Apple, Home, Calendar, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function BottomNav() {
  const pathname = usePathname()

  const navItems = [
    {
      name: 'Treinos',
      href: '/workouts',
      icon: Dumbbell,
      isActive: pathname === '/workouts',
    },
    {
      name: 'Dietas',
      href: '/nutrition',
      icon: Apple,
      isActive: pathname === '/nutrition',
    },
    {
      name: 'IA',
      href: '/dashboard',
      icon: Home,
      isActive: pathname === '/dashboard',
    },
    {
      name: 'Rotinas',
      href: '/weekly-routines',
      icon: Calendar,
      isActive: pathname === '/weekly-routines',
    },
    {
      name: 'Progresso',
      href: '/progress',
      icon: TrendingUp,
      isActive: pathname === '/progress',
    },
  ]

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors',
                item.isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="w-6 h-6" />
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
