"use client";
import { useState } from 'react';
import { Calculator as CalcIcon, DollarSign, Activity, Percent } from 'lucide-react';

export default function CalculatorPage() {
  const [cost, setCost] = useState(0);
  const [salvage, setSalvage] = useState(0);
  const [life, setLife] = useState(0);
  const [method, setMethod] = useState('straight-line');

  // Basic calculation for preview
  const annualDepreciation = method === 'straight-line' 
    ? (life > 0 ? (cost - salvage) / life : 0)
    : (life > 0 ? (cost * (2 / life)) : 0); // Simple double declining for year 1

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header>
        <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 dark:from-white to-slate-400">Depreciation Calculator</h2>
        <p className="text-slate-400 dark:text-slate-500 dark:text-slate-400 mt-1">Estimate asset depreciation over its useful life</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-500/10 rounded-xl text-indigo-400">
              <CalcIcon className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Parameters</h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 dark:text-slate-500 dark:text-slate-400 mb-1">Acquisition Cost ($)</label>
              <div className="relative">
                <DollarSign className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input 
                  type="number" 
                  value={cost}
                  onChange={(e) => setCost(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 dark:text-slate-500 dark:text-slate-400 mb-1">Salvage Value ($)</label>
              <div className="relative">
                <DollarSign className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input 
                  type="number" 
                  value={salvage}
                  onChange={(e) => setSalvage(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 dark:text-slate-500 dark:text-slate-400 mb-1">Useful Life (Years)</label>
              <div className="relative">
                <Activity className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input 
                  type="number" 
                  value={life}
                  onChange={(e) => setLife(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 dark:text-slate-500 dark:text-slate-400 mb-1">Depreciation Method</label>
              <select 
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all appearance-none"
              >
                <option value="straight-line">Straight Line</option>
                <option value="double-declining">Double Declining Balance</option>
              </select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden group">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all" />
              <h4 className="text-slate-400 dark:text-slate-500 dark:text-slate-400 text-sm font-medium">Year 1 Depreciation</h4>
              <p className="text-4xl font-bold mt-2 text-slate-900 dark:text-white">${Math.round(annualDepreciation).toLocaleString()}</p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden group">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-rose-500/10 rounded-full blur-2xl group-hover:bg-rose-500/20 transition-all" />
              <h4 className="text-slate-400 dark:text-slate-500 dark:text-slate-400 text-sm font-medium">Depreciable Base</h4>
              <p className="text-4xl font-bold mt-2 text-slate-900 dark:text-white">${Math.round(cost - salvage).toLocaleString()}</p>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl">
            <h3 className="text-lg font-semibold mb-6">Depreciation Schedule Preview</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-400 dark:text-slate-500 dark:text-slate-400">
                <thead className="text-xs uppercase bg-white/80 dark:bg-slate-950/50 text-slate-400 dark:text-slate-500 font-semibold">
                  <tr>
                    <th className="px-6 py-4">Year</th>
                    <th className="px-6 py-4">Beg. Book Value</th>
                    <th className="px-6 py-4">Depreciation</th>
                    <th className="px-6 py-4">Accum. Depr.</th>
                    <th className="px-6 py-4">End Book Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
                  {Array.from({ length: Math.min(life, 5) }).map((_, i) => {
                    const year = i + 1;
                    // Simplified logic for preview purposes
                    let depr = method === 'straight-line' ? (cost - salvage) / life : (cost * (2 / life)) * Math.pow(1 - (2/life), i);
                    let accum = method === 'straight-line' ? depr * year : cost - (cost * Math.pow(1 - (2/life), year));
                    let beg = cost - (method === 'straight-line' ? depr * i : cost - (cost * Math.pow(1 - (2/life), i)));
                    let end = beg - depr;

                    return (
                      <tr key={i} className="hover:bg-slate-100/30 dark:hover:bg-slate-800/20 transition-colors">
                        <td className="px-6 py-4 font-medium text-slate-700 dark:text-slate-300">Year {year}</td>
                        <td className="px-6 py-4">${Math.round(beg).toLocaleString()}</td>
                        <td className="px-6 py-4 text-rose-400">-${Math.round(depr).toLocaleString()}</td>
                        <td className="px-6 py-4">${Math.round(accum).toLocaleString()}</td>
                        <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">${Math.max(salvage, Math.round(end)).toLocaleString()}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {life > 5 && (
              <div className="mt-4 text-center text-sm text-slate-400 dark:text-slate-500 italic">
                Showing first 5 years of {life}-year schedule.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
