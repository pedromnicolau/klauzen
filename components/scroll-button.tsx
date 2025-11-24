
'use client'

import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'

export function ScrollButton() {
  const handleScroll = () => {
    document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <Button 
      size="lg" 
      variant="outline" 
      className="border-blue-500 text-blue-400 hover:bg-blue-950/50 w-full sm:w-auto"
      onClick={handleScroll}
    >
      Ver como funciona
      <ArrowRight className="ml-2 h-5 w-5" />
    </Button>
  )
}
