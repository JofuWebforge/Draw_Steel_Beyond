import './globals.css'
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Draw Steel Beyond',
  description: 'Digital compendium and character builder for Draw Steel RPG',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <header className="bg-draw-steel-dark text-white p-4">
          <div className="container mx-auto">
            <h1 className="text-2xl font-bold">Draw Steel Beyond</h1>
            <nav className="mt-2">
              <a href="/compendium" className="mr-4 hover:text-draw-steel-gold">
                Compendium
              </a>
              <a href="/character-builder" className="mr-4 hover:text-draw-steel-gold">
                Character Builder
              </a>
              <a href="/campaigns" className="mr-4 hover:text-draw-steel-gold">
                Campaigns
              </a>
            </nav>
          </div>
        </header>
        <main className="min-h-screen bg-gray-50">
          {children}
        </main>
        <footer className="bg-draw-steel-gray text-white p-4 text-center">
          <p>Draw Steel Beyond - Built with AI acceleration</p>
        </footer>
      </body>
    </html>
  )
}