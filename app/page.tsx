import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollButton } from '@/components/scroll-button'
import { 
  Brain, 
  Dumbbell, 
  Utensils, 
  TrendingUp, 
  Clock, 
  Target,
  Zap,
  Heart,
  LineChart,
  Sparkles,
  UserPlus,
  CheckCircle2,
  ArrowRight,
  Quote
} from 'lucide-react'

export default async function LandingPage() {
  const session = await getServerSession(authOptions)
  
  // Se o usuário estiver logado, redirecionar para dashboard
  if (session?.user) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-black text-white">
      {/* Navbar Fixo */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-lg border-b border-gray-800">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="relative w-8 h-8">
              <Image 
                src="/klauzen-logo.png" 
                alt="Klauzen.IA Logo" 
                width={32}
                height={32}
                className="object-contain"
              />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-blue-500 bg-clip-text text-transparent">
              Klauzen.IA
            </span>
          </Link>
          
          <div className="flex items-center gap-3">
            <Link href="/auth/login">
              <Button variant="ghost" className="text-white hover:text-blue-400">
                Entrar
              </Button>
            </Link>
            <Link href="/auth/signup">
              <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white">
                Cadastrar-se
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Seção Hero */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        {/* Background com gradiente */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-gray-900 to-black" />
        <div className="absolute inset-0 bg-[url('/landing/hero-image.jpg')] bg-cover bg-center opacity-10" />
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <h1 className="text-5xl lg:text-6xl font-bold leading-tight">
                Treine, evolua e se alimente com{' '}
                <span className="bg-gradient-to-r from-blue-400 to-blue-500 bg-clip-text text-transparent">
                  inteligência artificial
                </span>
              </h1>
              
              <p className="text-xl text-gray-300 leading-relaxed">
                A Klauzen.IA cria treinos e planos alimentares personalizados em segundos, 
                adaptados ao seu corpo, rotina e objetivos.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/auth/signup">
                  <Button size="lg" className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white w-full sm:w-auto">
                    <UserPlus className="mr-2 h-5 w-5" />
                    Comece agora gratuitamente
                  </Button>
                </Link>
                <ScrollButton />
              </div>

              <div className="flex items-center gap-6 text-sm text-gray-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span>Sem cartão de crédito</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span>Cancele quando quiser</span>
                </div>
              </div>
            </div>

            <div className="relative h-[600px] hidden lg:block">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-blue-700/20 rounded-3xl blur-3xl" />
              <Image
                src="/landing/app-mockup.png"
                alt="Klauzen.IA App"
                fill
                className="object-contain relative z-10 drop-shadow-2xl"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* Seção Como Funciona */}
      <section id="como-funciona" className="py-20 bg-gradient-to-b from-black to-gray-950">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Como funciona</h2>
            <p className="text-xl text-gray-400">Simples, rápido e inteligente</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-gradient-to-br from-gray-900 to-gray-950 border-gray-800 hover:border-blue-500 transition-all duration-300">
              <CardContent className="p-8 text-center space-y-4">
                <div className="w-16 h-16 mx-auto bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                  <UserPlus className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold">Conecte-se</h3>
                <p className="text-gray-400">
                  Crie sua conta e informe seus dados físicos e objetivos. 
                  Leva menos de 2 minutos.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-gray-900 to-gray-950 border-gray-800 hover:border-blue-500 transition-all duration-300">
              <CardContent className="p-8 text-center space-y-4">
                <div className="w-16 h-16 mx-auto bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                  <Brain className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold">A IA cria para você</h3>
                <p className="text-gray-400">
                  Treinos e dietas gerados automaticamente com base no seu perfil. 
                  Personalizados e eficientes.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-gray-900 to-gray-950 border-gray-800 hover:border-blue-500 transition-all duration-300">
              <CardContent className="p-8 text-center space-y-4">
                <div className="w-16 h-16 mx-auto bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold">Evolua toda semana</h3>
                <p className="text-gray-400">
                  Acompanhe progresso e receba novas rotinas otimizadas pela IA. 
                  Resultados reais e mensuráveis.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Seção Sobre a IA */}
      <section className="py-20 bg-gradient-to-b from-gray-950 to-black relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/10 to-blue-800/10" />
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-950/50 border border-blue-500 rounded-full">
                <Sparkles className="h-4 w-4 text-blue-400" />
                <span className="text-sm text-blue-400">Powered by AI</span>
              </div>
              
              <h2 className="text-4xl lg:text-5xl font-bold">
                Inteligência artificial que{' '}
                <span className="bg-gradient-to-r from-blue-400 to-blue-500 bg-clip-text text-transparent">
                  entende o seu corpo
                </span>
              </h2>
              
              <div className="space-y-4 text-lg text-gray-300">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-green-500 mt-1 flex-shrink-0" />
                  <p>
                    A IA analisa peso, idade, objetivo e preferências alimentares 
                    para criar um plano totalmente personalizado.
                  </p>
                </div>
                
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-green-500 mt-1 flex-shrink-0" />
                  <p>
                    Ajusta treinos e dietas conforme sua evolução, 
                    garantindo progressão contínua.
                  </p>
                </div>
                
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-green-500 mt-1 flex-shrink-0" />
                  <p>
                    Aprende com seu histórico para entregar resultados 
                    cada vez melhores e mais precisos.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/30 to-blue-700/30 rounded-3xl blur-3xl" />
              <Card className="relative bg-gradient-to-br from-gray-900 to-gray-950 border-gray-800 overflow-hidden">
                <CardContent className="p-8 space-y-4">
                  <div className="flex items-center gap-3">
                    <Brain className="h-8 w-8 text-blue-400" />
                    <span className="text-lg font-semibold">Assistente IA</span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-sm text-gray-300">
                        "Crie uma rotina de hipertrofia 5x por semana com dieta de 3000 calorias"
                      </p>
                    </div>
                    
                    <div className="bg-blue-950/50 border border-blue-500/30 rounded-lg p-4">
                      <p className="text-sm text-gray-300">
                        ✨ Perfeito! Vou criar uma rotina focada em hipertrofia com 
                        5 treinos semanais e um plano alimentar de 3000 kcal...
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Zap className="h-3 w-3" />
                    <span>Resposta gerada em 2 segundos</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Seção Recursos */}
      <section className="py-20 bg-gradient-to-b from-black to-gray-950">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">
              Tudo o que você precisa em um só lugar
            </h2>
            <p className="text-xl text-gray-400">
              Ferramentas completas para sua evolução fitness
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <Brain className="h-8 w-8" />,
                title: 'IA de treino inteligente',
                description: 'Treinos personalizados que evoluem com você'
              },
              {
                icon: <Utensils className="h-8 w-8" />,
                title: 'IA de nutrição automática',
                description: 'Dietas completas adaptadas aos seus objetivos'
              },
              {
                icon: <Target className="h-8 w-8" />,
                title: 'Rotinas semanais dinâmicas',
                description: 'Organize treinos e refeições da semana inteira'
              },
              {
                icon: <Clock className="h-8 w-8" />,
                title: 'Timer interativo nos treinos',
                description: 'Execute exercícios com cronômetro e alertas sonoros'
              },
              {
                icon: <LineChart className="h-8 w-8" />,
                title: 'Evolução e métricas diárias',
                description: 'Acompanhe peso, medidas e progresso visual'
              },
              {
                icon: <Heart className="h-8 w-8" />,
                title: 'Integração com perfil e IA',
                description: 'Chat conversacional para ajustes em tempo real'
              }
            ].map((feature, index) => (
              <Card 
                key={index}
                className="bg-gradient-to-br from-gray-900 to-gray-950 border-gray-800 hover:border-blue-500 transition-all duration-300 group"
              >
                <CardContent className="p-6 space-y-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                    {feature.icon}
                  </div>
                  <h3 className="text-lg font-bold">{feature.title}</h3>
                  <p className="text-gray-400 text-sm">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Seção Depoimentos */}
      <section className="py-20 bg-gradient-to-b from-gray-950 to-black">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Quem usa, recomenda</h2>
            <p className="text-xl text-gray-400">
              Resultados reais de pessoas reais
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Maria Silva',
                role: 'Praticante de musculação',
                text: 'A Klauzen.IA mudou meu treino — é como ter um personal digital. Os resultados vieram mais rápido do que imaginava!'
              },
              {
                name: 'João Santos',
                role: 'Corredor amador',
                text: 'Em 1 mês senti resultados reais e sem complicações. A IA entende exatamente o que eu preciso.'
              },
              {
                name: 'Ana Costa',
                role: 'Iniciante fitness',
                text: 'Nunca imaginei que seria tão fácil ter uma rotina completa. A plataforma é intuitiva e eficiente.'
              }
            ].map((testimonial, index) => (
              <Card 
                key={index}
                className="bg-gradient-to-br from-gray-900 to-gray-950 border-gray-800"
              >
                <CardContent className="p-6 space-y-4">
                  <Quote className="h-8 w-8 text-blue-400" />
                  <p className="text-gray-300 italic">"{testimonial.text}"</p>
                  <div className="flex items-center gap-3 pt-4 border-t border-gray-800">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center font-bold">
                      {testimonial.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{testimonial.name}</p>
                      <p className="text-xs text-gray-500">{testimonial.role}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Seção de Preços */}
      <section className="py-20 bg-gradient-to-b from-gray-950 to-black">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">
              Escolha o plano ideal para você
            </h2>
            <p className="text-xl text-gray-400">
              Comece grátis e evolua conforme suas necessidades
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* Plano Basic */}
            <Card className="bg-gradient-to-br from-gray-900 to-gray-950 border-gray-800">
              <CardContent className="p-8 space-y-6">
                <div>
                  <h3 className="text-2xl font-bold mb-2">Basic</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold">Grátis</span>
                  </div>
                  <p className="text-gray-400 text-sm mt-2">
                    Para começar sua jornada fitness
                  </p>
                </div>

                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">3 usos de IA/mês</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">1 rotina de treino</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">10 treinos</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">7 dietas</span>
                  </li>
                </ul>

                <Link href="/auth/signup">
                  <Button className="w-full" variant="outline">
                    Começar grátis
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Plano Pro */}
            <Card className="bg-gradient-to-br from-blue-950 to-gray-950 border-blue-500 relative">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-blue-600 rounded-full text-sm font-semibold">
                Mais Popular
              </div>
              <CardContent className="p-8 space-y-6">
                <div>
                  <h3 className="text-2xl font-bold mb-2">Pro</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold">R$ 59,90</span>
                    <span className="text-gray-400">/mês</span>
                  </div>
                  <p className="text-gray-400 text-sm mt-2">
                    Para quem busca resultados consistentes
                  </p>
                </div>

                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">IA de texto ilimitada</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">30 imagens IA/mês</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">100.000 tokens/mês</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">Tudo ilimitado</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">Suporte prioritário</span>
                  </li>
                </ul>

                <Link href="/auth/signup">
                  <Button className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800">
                    Começar teste grátis
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Plano Ultra */}
            <Card className="bg-gradient-to-br from-gray-900 to-gray-950 border-gray-800">
              <CardContent className="p-8 space-y-6">
                <div>
                  <h3 className="text-2xl font-bold mb-2">Ultra</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold">R$ 99,90</span>
                    <span className="text-gray-400">/mês</span>
                  </div>
                  <p className="text-gray-400 text-sm mt-2">
                    Para atletas e entusiastas dedicados
                  </p>
                </div>

                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">IA de texto ilimitada</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">Imagens IA ilimitadas</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">500.000 tokens/mês</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">Tudo ilimitado</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">Acesso antecipado</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-300">Suporte premium 24/7</span>
                  </li>
                </ul>

                <Link href="/auth/signup">
                  <Button className="w-full" variant="outline">
                    Começar teste grátis
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Seção CTA Final */}
      <section className="py-20 bg-gradient-to-b from-black to-gray-950 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/20 to-blue-800/20" />
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-8">
            <h2 className="text-4xl lg:text-5xl font-bold">
              Pronto para transformar seu treino?
            </h2>
            
            <p className="text-xl text-gray-300">
              Junte-se a milhares de pessoas que já estão alcançando seus objetivos 
              com a ajuda da inteligência artificial.
            </p>
            
            <Link href="/auth/signup">
              <Button 
                size="lg" 
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-lg px-8 py-6"
              >
                <UserPlus className="mr-2 h-6 w-6" />
                Crie sua conta gratuita agora
              </Button>
            </Link>

            <p className="text-sm text-gray-500">
              Sem compromisso. Cancele quando quiser.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 bg-black border-t border-gray-900">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-blue-500 bg-clip-text text-transparent">
                Klauzen.IA
              </span>
            </div>
            
            <p className="text-gray-500 text-sm">
              © 2025 Klauzen.IA. Todos os direitos reservados.
            </p>
            
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <Link href="/auth/login" className="hover:text-blue-400 transition-colors">
                Entrar
              </Link>
              <Link href="/auth/signup" className="hover:text-blue-400 transition-colors">
                Cadastrar
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
