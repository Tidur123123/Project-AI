"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Briefcase, Calculator, FileText, Sparkles, FileSpreadsheet, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

export default function Sidebar() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <div className="w-64 flex flex-col justify-between h-full p-6 bg-white dark:bg-slate-950">
      <div>
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Sparkles className="w-6 h-6 text-slate-900 dark:text-white" />
          </div>
          <h1 className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">DepreAI.</h1>
        </div>
        
        <nav className="space-y-2">
          <NavItem href="/" icon={<LayoutDashboard />} label="Dashboard" active={pathname === '/'} />
          <NavItem href="/assets" icon={<Briefcase />} label="Assets" active={pathname === '/assets' || pathname === '/assets/add'} />
          <NavItem href="/import" icon={<FileSpreadsheet />} label="Import Data" active={pathname === '/import'} />
          <NavItem href="/calculator" icon={<Calculator />} label="Calculator" active={pathname === '/calculator'} />
          <NavItem href="/reports" icon={<FileText />} label="Reports" active={pathname === '/reports'} />
          <NavItem href="/ai" icon={<Sparkles className="w-5 h-5 text-indigo-400" />} label="AI Assistant" active={pathname === '/ai'} />
        </nav>
      </div>
      
      <div className="space-y-2">

        
        <button 
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white transition-all duration-300"
        >
          <div className="flex items-center gap-3">
            {mounted && theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            <span>Theme</span>
          </div>
          <span className="text-xs uppercase tracking-wider font-semibold opacity-50">{mounted ? theme : ''}</span>
        </button>

        <div className="mt-8 p-4 bg-gradient-to-br from-white dark:from-slate-900 to-slate-50 dark:to-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/50">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">AI Assistant is active</p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm font-medium text-slate-900 dark:text-white">System Optimal</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function NavItem({ href, icon, label, active = false }: any) {
  return (
    <Link href={href} className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${active ? 'bg-indigo-500/10 text-indigo-400 font-medium' : 'text-slate-400 dark:text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-800 dark:hover:text-slate-200'}`}>
      <span className="w-5 h-5">{icon}</span>
      <span>{label}</span>
    </Link>
  );
}
