import './globals.css'
import { Inter } from 'next/font/google'
import Sidebar from './Sidebar';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'] })

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 flex h-screen overflow-hidden`}>
        <Providers>
          <Sidebar />
          <main className="flex-1 overflow-y-auto bg-slate-50/50 dark:bg-slate-900/50 rounded-tl-3xl border-t border-l border-slate-200 dark:border-slate-800 shadow-2xl p-8">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  )
}
