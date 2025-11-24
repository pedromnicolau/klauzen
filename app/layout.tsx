
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/theme-provider'
import { SessionProvider } from '@/components/session-provider'
import { Toaster } from '@/components/ui/toaster'

const inter = Inter({ subsets: ['latin'] })

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || 'http://localhost:3000'),
  title: 'Klauzen.IA - Transformação Pessoal Inteligente',
  description: 'Plataforma inteligente de transformação pessoal com foco em corpo, mente e performance, baseada na filosofia Kaizen.',
  icons: {
    icon: '/klauzen-logo.png',
    shortcut: '/klauzen-logo.png',
    apple: '/klauzen-logo.png',
  },
  openGraph: {
    title: 'Klauzen.IA - Transformação Pessoal Inteligente',
    description: 'Plataforma inteligente de transformação pessoal com foco em corpo, mente e performance, baseada na filosofia Kaizen.',
    images: ['/og-image.png'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={inter.className}>
        <SessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            {children}
            <Toaster />
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  )
}
