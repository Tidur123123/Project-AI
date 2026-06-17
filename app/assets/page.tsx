"use client";
import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import { Plus, Search, Filter, MoreHorizontal, X, ChevronDown } from 'lucide-react';

// Parse stored cost string like "Rp 15.000.000" → number
function parseCost(str: string): number {
  if (!str) return 0;
  return Number(String(str).replace(/[^0-9]/g, '')) || 0;
}

// Years elapsed from purchase date to today
function yearsElapsed(dateStr: string): number {
  if (!dateStr) return 0;
  const purchase = new Date(dateStr);
  const now = new Date();
  return Math.max(0, (now.getTime() - purchase.getTime()) / (1000 * 60 * 60 * 24 * 365.25));
}

// Remaining useful life in years (clamped ≥ 0)
function usefulLifeLeft(asset: any): number {
  const total = Number(asset.usefulLife) || 0;
  const elapsed = yearsElapsed(asset.date);
  return Math.max(0, total - elapsed);
}

// Current book value based on depreciation method
function bookValue(asset: any): number {
  const cost = parseCost(asset.cost);
  const residual = parseCost(asset.residualValue);
  const total = Number(asset.usefulLife) || 1;
  const elapsed = yearsElapsed(asset.date);

  if (asset.method === 'Double Declining Balance') {
    const rate = (2 / total);
    let bv = cost;
    // Apply DDB year by year up to elapsed years
    const wholeYears = Math.min(Math.floor(elapsed), total);
    for (let i = 0; i < wholeYears; i++) {
      const dep = bv * rate;
      bv = Math.max(residual, bv - dep);
    }
    // Partial year fraction
    const fraction = elapsed - wholeYears;
    if (fraction > 0 && wholeYears < total) {
      const dep = bv * rate * fraction;
      bv = Math.max(residual, bv - dep);
    }
    return Math.max(residual, bv);
  } else {
    // Straight Line
    const annualDep = (cost - residual) / total;
    const totalDep = annualDep * Math.min(elapsed, total);
    return Math.max(residual, cost - totalDep);
  }
}

function formatRp(val: number): string {
  return 'Rp ' + Math.round(val).toLocaleString('id-ID');
}

function lifeLeftLabel(yearsLeft: number): string {
  if (yearsLeft <= 0) return 'Expired';
  const years = Math.floor(yearsLeft);
  const months = Math.round((yearsLeft - years) * 12);
  if (years === 0) return `${months}mo left`;
  if (months === 0) return `${years}yr left`;
  return `${years}yr ${months}mo left`;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<any[]>([]);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const storedAssets = localStorage.getItem('assets');
    if (storedAssets) {
      setAssets(JSON.parse(storedAssets));
    }
  }, []);

  // Close filter dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Derive unique categories and methods for filter options
  const uniqueCategories = Array.from(new Set(assets.map(a => a.category).filter(Boolean)));
  const uniqueMethods = Array.from(new Set(assets.map(a => a.method).filter(Boolean)));
  const allStatuses = ['Active', 'Inactive', 'Disposed'];

  // Active filter count badge
  const activeFilterCount = [filterCategory, filterStatus, filterMethod].filter(Boolean).length;

  const clearFilters = () => {
    setFilterCategory('');
    setFilterStatus('');
    setFilterMethod('');
  };

  const filteredAssets = assets.filter(asset => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (asset.id && asset.id.toLowerCase().includes(q)) ||
      (asset.name && asset.name.toLowerCase().includes(q)) ||
      (asset.category && asset.category.toLowerCase().includes(q));
    const matchesCategory = !filterCategory || asset.category === filterCategory;
    const matchesStatus = !filterStatus || asset.status === filterStatus;
    const matchesMethod = !filterMethod || asset.method === filterMethod;
    return matchesSearch && matchesCategory && matchesStatus && matchesMethod;
  });

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 dark:from-white to-slate-400">Asset Management</h2>
          <p className="text-slate-400 dark:text-slate-500 dark:text-slate-400 mt-1">Manage your company's fixed assets</p>
        </div>
        <Link href="/assets/add" className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-slate-900 dark:text-white rounded-xl font-medium transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Add Asset
        </Link>
      </header>

      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-visible relative z-30">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50 gap-4 flex-wrap">
          <div className="relative w-96">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search assets by name, ID, or category..."
              className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-12 pr-4 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
          </div>

          {/* Filter Button + Dropdown */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => setFilterOpen(prev => !prev)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all border text-sm font-medium
                ${filterOpen || activeFilterCount > 0
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-600/20'
                  : 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/50'
                }`}
            >
              <Filter className="w-4 h-4" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white text-indigo-600 text-xs font-bold">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${filterOpen ? 'rotate-180' : ''}`} />
            </button>

            {filterOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">Filter Assets</span>
                  {activeFilterCount > 0 && (
                    <button
                      onClick={clearFilters}
                      className="text-xs text-rose-500 hover:text-rose-400 flex items-center gap-1 transition-colors"
                    >
                      <X className="w-3 h-3" /> Clear all
                    </button>
                  )}
                </div>

                {/* Category Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Category</label>
                  <select
                    value={filterCategory}
                    onChange={e => setFilterCategory(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  >
                    <option value="">All Categories</option>
                    {uniqueCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Status Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status</label>
                  <div className="flex flex-wrap gap-2">
                    {allStatuses.map(s => (
                      <button
                        key={s}
                        onClick={() => setFilterStatus(filterStatus === s ? '' : s)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                          filterStatus === s
                            ? s === 'Active'
                              ? 'bg-emerald-500 text-white border-emerald-500'
                              : s === 'Inactive'
                              ? 'bg-amber-500 text-white border-amber-500'
                              : 'bg-rose-500 text-white border-rose-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Method Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Depreciation Method</label>
                  <select
                    value={filterMethod}
                    onChange={e => setFilterMethod(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  >
                    <option value="">All Methods</option>
                    {uniqueMethods.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div className="pt-1 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    Showing <span className="font-semibold text-slate-700 dark:text-slate-300">{filteredAssets.length}</span> of <span className="font-semibold text-slate-700 dark:text-slate-300">{assets.length}</span> assets
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-400 dark:text-slate-500 dark:text-slate-400">
            <thead className="text-xs uppercase bg-white/80 dark:bg-slate-950/50 text-slate-400 dark:text-slate-500 font-semibold">
              <tr>
                <th className="px-6 py-4">Asset ID</th>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Acquisition Cost</th>
                <th className="px-6 py-4">Depr. Method</th>
                <th className="px-6 py-4">Useful Life Left</th>
                <th className="px-6 py-4">Value Left</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400 dark:text-slate-500">
                    {assets.length === 0
                      ? 'No assets found. Click "Add Asset" to get started.'
                      : 'No assets match your current filters.'}
                  </td>
                </tr>
              ) : (
                filteredAssets.map((asset, idx) => (
                <tr key={idx} className="hover:bg-slate-100/30 dark:hover:bg-slate-800/20 transition-colors group">
                  <td className="px-6 py-4 font-medium text-slate-700 dark:text-slate-300">{asset.id}</td>
                  <td className="px-6 py-4 text-slate-900 dark:text-white font-medium">{asset.name}</td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 bg-white dark:bg-slate-800 rounded-full text-xs text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/50">
                      {asset.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-200">{asset.cost}</td>
                  <td className="px-6 py-4">{asset.method}</td>
                  <td className="px-6 py-4 min-w-[160px]">
                    {(() => {
                      const total = Number(asset.usefulLife) || 0;
                      const left = usefulLifeLeft(asset);
                      const pct = total > 0 ? Math.min(100, (left / total) * 100) : 0;
                      const expired = left <= 0;
                      return (
                        <div className="space-y-1">
                          <span className={`text-xs font-semibold ${
                            expired ? 'text-rose-400' : pct > 40 ? 'text-emerald-400' : 'text-amber-400'
                          }`}>
                            {lifeLeftLabel(left)}
                          </span>
                          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-1.5 rounded-full transition-all ${
                                expired ? 'bg-rose-500' : pct > 40 ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">
                            {total}yr total
                          </span>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 min-w-[140px]">
                    {(() => {
                      const cost = parseCost(asset.cost);
                      const bv = bookValue(asset);
                      const pct = cost > 0 ? Math.min(100, (bv / cost) * 100) : 0;
                      return (
                        <div className="space-y-1">
                          <span className="text-xs font-semibold text-indigo-400">
                            {formatRp(bv)}
                          </span>
                          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="h-1.5 rounded-full bg-indigo-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">
                            {Math.round(pct)}% of cost
                          </span>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      asset.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                    }`}>
                      {asset.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right relative">
                    {activeMenu === asset.id && (
                      <div className="fixed inset-0 z-40 cursor-default" onClick={(e) => { e.stopPropagation(); setActiveMenu(null); }} />
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === asset.id ? null : asset.id); }}
                      className="p-2 text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors relative z-50"
                    >
                      <MoreHorizontal className="w-5 h-5" />
                    </button>

                    {activeMenu === asset.id && (
                      <div className="absolute right-8 top-10 w-36 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 overflow-hidden text-left flex flex-col">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const newName = prompt("Edit Asset Name:", asset.name);
                            if (newName && newName.trim() !== '') {
                              const newAssets = assets.map(a => a.id === asset.id ? { ...a, name: newName } : a);
                              setAssets(newAssets);
                              localStorage.setItem('assets', JSON.stringify(newAssets));
                            }
                            setActiveMenu(null);
                          }}
                          className="w-full px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
                        >
                          Edit Name
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const newCost = prompt("Edit Acquisition Cost:", asset.cost);
                            if (newCost && newCost.trim() !== '') {
                              const newAssets = assets.map(a => a.id === asset.id ? { ...a, cost: newCost } : a);
                              setAssets(newAssets);
                              localStorage.setItem('assets', JSON.stringify(newAssets));
                            }
                            setActiveMenu(null);
                          }}
                          className="w-full px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
                        >
                          Edit Cost
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const newCat = prompt("Edit Category:", asset.category);
                            if (newCat && newCat.trim() !== '') {
                              const newAssets = assets.map(a => a.id === asset.id ? { ...a, category: newCat } : a);
                              setAssets(newAssets);
                              localStorage.setItem('assets', JSON.stringify(newAssets));
                            }
                            setActiveMenu(null);
                          }}
                          className="w-full px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
                        >
                          Edit Category
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const newStatus = prompt("Edit Status (e.g. Active, Inactive, Disposed):", asset.status);
                            if (newStatus && newStatus.trim() !== '') {
                              const newAssets = assets.map(a => a.id === asset.id ? { ...a, status: newStatus } : a);
                              setAssets(newAssets);
                              localStorage.setItem('assets', JSON.stringify(newAssets));
                            }
                            setActiveMenu(null);
                          }}
                          className="w-full px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left border-b border-slate-200 dark:border-slate-800"
                        >
                          Edit Status
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Are you sure you want to remove ${asset.name}?`)) {
                              const newAssets = assets.filter(a => a.id !== asset.id);
                              setAssets(newAssets);
                              localStorage.setItem('assets', JSON.stringify(newAssets));
                            }
                            setActiveMenu(null);
                          }}
                          className="w-full px-4 py-2.5 text-sm text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors text-left font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
