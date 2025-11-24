'use client'

import Sidebar from '@/components/sidebar'
import BottomNav from '@/components/bottom-nav'
import { usePathname } from 'next/navigation'

export default function LayoutWrapper({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  
  // Esconder menus durante execução de treino
  const isExecutingWorkout = pathname?.includes('/workouts/') && pathname?.includes('/execute')

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {!isExecutingWorkout && <Sidebar />}
      <main className={isExecutingWorkout ? "" : "lg:pl-64 pt-16 lg:pt-0 pb-20 md:pb-0"}>
        <div className={isExecutingWorkout ? "" : "p-4 lg:p-8 max-w-full"}>
          {children}
        </div>
      </main>
      {!isExecutingWorkout && <BottomNav />}
    </div>
  )
}
