import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { SessionProvider } from '@/components/session-provider'
import LayoutWrapper from './layout-wrapper'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  return (
    <SessionProvider session={session}>
      <LayoutWrapper>
        {children}
      </LayoutWrapper>
    </SessionProvider>
  )
}
