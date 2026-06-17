"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUpRight, TrendingDown, DollarSign, Activity, Sparkles, Brain, Plus, AlertCircle, FileSpreadsheet } from 'lucide-react';

export default function Dashboard() {
  const [assets, setAssets] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [isGeneratingRecs, setIsGeneratingRecs] = useState(false);

  useEffect(() => {
    const storedAssets = localStorage.getItem('assets');
    if (storedAssets) {
      setAssets(JSON.parse(storedAssets));
    }
  }, []);

  const parseCost = (val: any) => {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    // Strip everything except raw digits to correctly parse Rupiah (e.g. Rp 50.000.000 -> 50000000)
    return parseInt(String(val).replace(/[^0-9]/g, ''), 10) || 0;
  };

  // Metric Calculations
  const metrics = (() => {
    let totalCost = 0;
    let totalAccumulated = 0;
    let totalNetBookValue = 0;
    let yearlyDeprExpense = 0;

    const currentYear = new Date().getFullYear();
    const life = 5; // Default useful life in years

    assets.forEach((asset) => {
      const cost = parseCost(asset.cost);
      const residual = parseCost(asset.residualValue || 0);
      
      const acqYear = asset.date ? new Date(asset.date).getFullYear() : currentYear;
      const yearIndex = Math.max(1, currentYear - acqYear + 1);

      let accumulated = 0;
      let bookValue = cost;
      let currentDep = 0;

      if (asset.method === 'Straight Line') {
        const annualDep = Math.floor((cost - residual) / life);
        const effectiveYears = Math.min(yearIndex, life);
        accumulated = annualDep * effectiveYears;
        currentDep = yearIndex <= life ? annualDep : 0;
        bookValue = cost - accumulated;
        if (bookValue < residual) {
          accumulated = cost - residual;
          bookValue = residual;
        }
      } else if (asset.method === 'Double Declining Balance') {
        const rate = 2 / life;
        for (let i = 1; i <= yearIndex; i++) {
          if (bookValue <= residual) {
            if (i === yearIndex) currentDep = 0;
            break;
          }
          currentDep = bookValue * rate;
          if (bookValue - currentDep < residual) {
            currentDep = bookValue - residual;
          }
          if (i === life && bookValue - currentDep > residual) {
            currentDep = bookValue - residual;
          }
          accumulated += currentDep;
          bookValue -= currentDep;
        }
        if (yearIndex > life) currentDep = 0;
      }

      totalCost += cost;
      totalAccumulated += accumulated;
      totalNetBookValue += bookValue;
      yearlyDeprExpense += currentDep;
    });

    return {
      totalCost,
      totalAccumulated,
      totalNetBookValue,
      yearlyDeprExpense,
    };
  })();

  // Multi-year forecast (2026 - 2032)
  const forecastData = (() => {
    const years = [2026, 2027, 2028, 2029, 2030, 2031, 2032];
    const life = 5;

    const data = years.map((year) => {
      let accumulatedDepr = 0;
      
      assets.forEach((asset) => {
        const cost = parseCost(asset.cost);
        const residual = parseCost(asset.residualValue || 0);
        const acqYear = asset.date ? new Date(asset.date).getFullYear() : 2026;
        const yearIndex = Math.max(1, year - acqYear + 1);

        let accumulated = 0;
        let bookValue = cost;

        if (asset.method === 'Straight Line') {
          const annualDep = Math.floor((cost - residual) / life);
          const effectiveYears = Math.min(yearIndex, life);
          accumulated = annualDep * effectiveYears;
          if (cost - accumulated < residual) {
            accumulated = cost - residual;
          }
        } else if (asset.method === 'Double Declining Balance') {
          const rate = 2 / life;
          for (let i = 1; i <= yearIndex; i++) {
            if (bookValue <= residual) break;
            let currentDep = bookValue * rate;
            if (bookValue - currentDep < residual) {
              currentDep = bookValue - residual;
            }
            if (i === life && bookValue - currentDep > residual) {
              currentDep = bookValue - residual;
            }
            accumulated += currentDep;
            bookValue -= currentDep;
          }
        }
        accumulatedDepr += accumulated;
      });

      return {
        year,
        accumulated: accumulatedDepr,
      };
    });

    // Find the max value to scale chart height properly
    const maxAccumulated = Math.max(...data.map(d => d.accumulated), 1);
    
    return data.map(d => ({
      ...d,
      heightPercentage: Math.max(10, Math.min(100, (d.accumulated / maxAccumulated) * 100))
    }));
  })();

  // Generate dynamic recommendation with Gemini API
  const generateRecommendations = async () => {
    if (assets.length === 0 || isGeneratingRecs) return;
    setIsGeneratingRecs(true);

    try {
      const assetList = assets.map(a => `- ${a.name} (Cost: ${a.cost}, Method: ${a.method}, Category: ${a.category})`).join('\n');
      const prompt = `Give exactly 3 extremely short, practical financial advice bullets (max 15 words per bullet) for asset optimization and IFRS 16 compliance for the following company assets. Format the response as a simple list separated by newlines, do not add numbered lists or labels:\n${assetList}`;

      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt })
      });

      const data = await response.json();
      if (response.ok && data.text) {
        // Split by newline and filter empty ones
        const bullets = data.text
          .split('\n')
          .map((b: string) => b.replace(/^-\s*/, '').replace(/^\d+\.\s*/, '').trim())
          .filter((b: string) => b.length > 0)
          .slice(0, 3);
        setRecommendations(bullets);
      } else {
        throw new Error(data.error || 'Failed to fetch recommendations');
      }
    } catch (e) {
      console.error(e);
      setRecommendations([
        "Optimize write-down cycles for active vehicles under Straight Line method.",
        "Ensure all depreciation schedules are fully auditable for upcoming Q4 review.",
        "Consider Double Declining method for high-wear assets to maximize early tax shields."
      ]);
    } finally {
      setIsGeneratingRecs(false);
    }
  };

  // Generate default recommendations if assets exist
  useEffect(() => {
    if (assets.length > 0 && recommendations.length === 0) {
      generateRecommendations();
    }
  }, [assets]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 dark:from-white to-slate-400">Financial Overview</h2>
          <p className="text-slate-400 dark:text-slate-500 dark:text-slate-400 mt-1">IFRS 16 Compliant Asset Depreciation</p>
        </div>
        <div className="flex gap-3">
          <Link href="/import" className="px-4 py-2.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-all font-medium text-sm flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4" /> Import Excel
          </Link>
        </div>
      </header>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Fixed Assets" 
          value={`Rp ${metrics.totalCost.toLocaleString('id-ID')}`} 
          icon={<DollarSign />} 
          trend={metrics.totalCost > 0 ? "100%" : "0%"} 
        />
        <StatCard 
          title="Accumulated Depr." 
          value={`Rp ${metrics.totalAccumulated.toLocaleString('id-ID')}`} 
          icon={<TrendingDown />} 
          trend={metrics.totalCost > 0 ? ((metrics.totalAccumulated / metrics.totalCost) * 100).toFixed(1) + '%' : '0%'} 
          neutral 
        />
        <StatCard 
          title="Net Book Value" 
          value={`Rp ${metrics.totalNetBookValue.toLocaleString('id-ID')}`} 
          icon={<Activity />} 
          trend={metrics.totalCost > 0 ? ((metrics.totalNetBookValue / metrics.totalCost) * 100).toFixed(1) + '%' : '0%'} 
        />
        <StatCard 
          title="Yearly Expense" 
          value={`Rp ${Math.floor(metrics.yearlyDeprExpense).toLocaleString('id-ID')}`} 
          icon={<ArrowUpRight />} 
          trend="Per Year" 
          neutral 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Depreciation Forecast Chart */}
        <div className="lg:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold mb-2">Depreciation Forecast (2026-2032)</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">Visualizing long-term accumulated amortization of all current portfolio assets</p>
          </div>
          
          {assets.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center">
              <AlertCircle className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Chart Unavailable</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm">Please import asset spreadsheets or add assets manually to populate forecast charts.</p>
            </div>
          ) : (
            <div className="flex items-end gap-2 sm:gap-4 justify-between w-full px-2" style={{ height: '220px' }}>
              {forecastData.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2 group relative" style={{ height: '100%' }}>
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 bg-slate-950 text-white text-[10px] py-1 px-2.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl pointer-events-none z-10">
                    Rp {Math.floor(d.accumulated).toLocaleString('id-ID')}
                  </div>

                  {/* Bar track */}
                  <div className="w-full flex-1 flex items-end relative rounded-t-xl overflow-hidden bg-slate-200 dark:bg-slate-800">
                    <div
                      className="w-full bg-gradient-to-t from-indigo-600 to-purple-500 rounded-t-xl transition-all duration-1000 group-hover:brightness-125 shadow-lg shadow-indigo-500/20"
                      style={{ height: `${d.heightPercentage}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 shrink-0">{d.year}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Recommendations panel */}
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -right-8 -top-8 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all" />
          
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">AI Recommendations</h3>
              <button 
                onClick={generateRecommendations} 
                disabled={isGeneratingRecs || assets.length === 0}
                className="p-1.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-colors border border-indigo-500/10 disabled:opacity-30"
                title="Regenerate Recommendations"
              >
                <Sparkles className={`w-4 h-4 ${isGeneratingRecs ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {assets.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 space-y-4">
                <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-400">
                  <Brain className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No Asset Data Found</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Add your assets manually or import files to enable dynamic, automated Gemini insights.</p>
                </div>
                <Link href="/assets" className="px-4 py-2 bg-indigo-600/15 text-indigo-400 hover:bg-indigo-600/25 transition-all text-xs font-semibold rounded-xl flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> Register Asset
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {recommendations.length > 0 ? (
                  recommendations.map((rec, idx) => (
                    <RecommendationItem 
                      key={idx} 
                      title={`Insight #${idx + 1}`} 
                      desc={rec} 
                      tag="OPTIMIZE" 
                    />
                  ))
                ) : (
                  <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                    <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                    Crunching depreciation curves...
                  </div>
                )}
              </div>
            )}
          </div>

          {assets.length > 0 && (
            <Link 
              href="/ai" 
              className="mt-6 flex items-center justify-center gap-2 p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/30 text-xs font-semibold rounded-2xl hover:bg-indigo-500/5 transition-all text-indigo-400 shadow-sm"
            >
              Ask DepreAI Assistant <ArrowUpRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, trend, neutral }: any) {
  return (
    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-lg relative overflow-hidden group">
      <div className="absolute -right-6 -top-6 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all" />
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 bg-white dark:bg-slate-950 text-indigo-400 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
          {icon}
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${neutral ? 'bg-indigo-500/10 text-indigo-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
          {trend}
        </span>
      </div>
      <h4 className="text-slate-400 dark:text-slate-500 dark:text-slate-400 text-sm font-medium">{title}</h4>
      <p className="text-2xl font-bold mt-1 tracking-tight text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}

function RecommendationItem({ title, desc, tag }: any) {
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer">
      <div className="flex justify-between items-center mb-2">
        <h4 className="font-semibold text-xs text-indigo-400">{title}</h4>
        <span className="text-[9px] uppercase tracking-wider font-bold bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded">{tag}</span>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">{desc}</p>
    </div>
  );
}
