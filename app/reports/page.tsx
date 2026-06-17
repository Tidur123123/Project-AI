"use client";
import { useState, useEffect, useRef } from 'react';
import { FileText, Download, Filter, FileBarChart, CheckCircle2, AlertCircle, X, ChevronDown } from 'lucide-react';

export default function ReportsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCompliance, setFilterCompliance] = useState('');
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const storedReports = localStorage.getItem('reports');
    if (storedReports) {
      setReports(JSON.parse(storedReports));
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

  const uniqueTypes = Array.from(new Set(reports.map(r => r.type).filter(Boolean)));
  const allStatuses = ['Generated', 'Draft', 'Failed'];
  const activeFilterCount = [filterType, filterStatus, filterCompliance].filter(Boolean).length;

  const clearFilters = () => {
    setFilterType('');
    setFilterStatus('');
    setFilterCompliance('');
  };

  const filteredReports = reports.filter(r => {
    const matchesType = !filterType || r.type === filterType;
    const matchesStatus = !filterStatus || r.status === filterStatus;
    const matchesCompliance =
      !filterCompliance ||
      (filterCompliance === 'passed' && r.compliant === true) ||
      (filterCompliance === 'warning' && r.compliant !== true);
    return matchesType && matchesStatus && matchesCompliance;
  });

  const handleGenerateReport = () => {
    setIsGenerating(true);
    setTimeout(() => {
      const monthYear = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
      const newReport = {
        id: `REP-${Math.floor(1000 + Math.random() * 9000)}`,
        name: `IFRS 16 Compliance - ${monthYear}`,
        date: new Date().toISOString().split('T')[0],
        type: 'Depreciation Summary',
        status: 'Generated',
        compliant: true
      };

      const updatedReports = [newReport, ...reports];
      setReports(updatedReports);
      localStorage.setItem('reports', JSON.stringify(updatedReports));
      setIsGenerating(false);
    }, 800);
  };

  const handleExport = (report: any) => {
    setActiveMenu(null);
    const storedAssets = JSON.parse(localStorage.getItem('assets') || '[]');
    if (storedAssets.length === 0) {
      alert("No assets found to include in the report.");
      return;
    }

    const parseCurrency = (val: any) => {
      if (typeof val === 'number') return val;
      if (!val) return 0;
      return parseInt(String(val).replace(/[^0-9]/g, ''), 10) || 0;
    };

    const currentYear = new Date().getFullYear();

    const generateSchedule = (assets: any[], methodFilter: string) => {
      const filtered = assets.filter(a => a.method === methodFilter);
      if (filtered.length === 0) return [];

      const minYear = Math.min(...filtered.map(a => {
        if (!a.date) return currentYear;
        const d = new Date(a.date).getFullYear();
        return isNaN(d) ? currentYear : d;
      }));
      const schedule = [];

      for (let y = minYear; y <= currentYear; y++) {
        let begBookValue = 0;
        let annDepr = 0;
        let accumDepr = 0;
        let endBookValue = 0;

        filtered.forEach(asset => {
          const acqYear = (() => {
            if (!asset.date) return currentYear;
            const d = new Date(asset.date).getFullYear();
            return isNaN(d) ? currentYear : d;
          })();
          if (y < acqYear) return;

          const cost = parseCurrency(asset.cost);
          const residual = parseCurrency(asset.residualValue);
          const life = parseInt(asset.usefulLife) || 5;

          if (methodFilter === 'Straight Line') {
            const annual = Math.floor((cost - residual) / life);
            const yearsActiveToY = y - acqYear + 1;

            const yearsBefore = Math.max(0, yearsActiveToY - 1);
            let accBefore = annual * yearsBefore;
            if (cost - accBefore < residual) accBefore = cost - residual;

            let bvBefore = cost - accBefore;
            begBookValue += bvBefore;

            let dep = 0;
            if (yearsActiveToY <= life && bvBefore > residual) {
              dep = annual;
              if (bvBefore - dep < residual) dep = bvBefore - residual;
            }

            annDepr += dep;
            accumDepr += (accBefore + dep);
            endBookValue += (bvBefore - dep);

          } else {
            const rate = 2 / life;
            let currentBv = cost;
            let currentAcc = 0;

            for (let i = acqYear; i < y; i++) {
              if (currentBv <= residual) break;
              let d = currentBv * rate;
              if (currentBv - d < residual) d = currentBv - residual;
              currentAcc += d;
              currentBv -= d;
            }

            begBookValue += currentBv;

            let currentD = 0;
            if (y - acqYear + 1 <= life && currentBv > residual) {
              currentD = currentBv * rate;
              if (currentBv - currentD < residual) currentD = currentBv - residual;

              if (y - acqYear + 1 === life && currentBv - currentD > residual) {
                currentD = currentBv - residual;
              }
            }

            annDepr += currentD;
            accumDepr += (currentAcc + currentD);
            endBookValue += (currentBv - currentD);
          }
        });

        schedule.push([
          y,
          `Rp ${begBookValue.toLocaleString('id-ID')}`,
          `Rp ${annDepr.toLocaleString('id-ID')}`,
          `Rp ${accumDepr.toLocaleString('id-ID')}`,
          `Rp ${endBookValue.toLocaleString('id-ID')}`
        ]);
      }
      return schedule;
    };

    const slRows = generateSchedule(storedAssets, 'Straight Line');
    const ddbRows = generateSchedule(storedAssets, 'Double Declining Balance');

    const aoa: any[] = [];

    aoa.push(["Straight Line Depreciation Schedule", "", "", "", ""]);
    aoa.push(["Year", "Book Value\nBeginning of Year", "Annual Depreciation\nExpense", "Accumulated\nDepreciation", "Book Value\nEnd of Year"]);
    if (slRows.length > 0) aoa.push(...slRows);
    else aoa.push(["", "", "", "", ""]);

    aoa.push([]);
    aoa.push([]);

    const ddbTitleRowIndex = aoa.length;
    aoa.push(["Double Declining Balance Depreciation Schedule", "", "", "", ""]);
    aoa.push(["Year", "Book Value\nBeginning of Year", "Annual Depreciation\nExpense", "Accumulated\nDepreciation", "Book Value\nEnd of Year"]);
    if (ddbRows.length > 0) aoa.push(...ddbRows);
    else aoa.push(["", "", "", "", ""]);

    import('xlsx').then(XLSX => {
      const ws = XLSX.utils.aoa_to_sheet(aoa);

      ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } },
        { s: { r: ddbTitleRowIndex, c: 0 }, e: { r: ddbTitleRowIndex, c: 4 } }
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Depreciation Report");

      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;

      const safeName = report.name.replace(/[^a-zA-Z0-9_-]/g, '_');
      link.download = `${safeName}.xlsx`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 dark:from-white to-slate-400">Financial Reports</h2>
          <p className="text-slate-400 dark:text-slate-500 dark:text-slate-400 mt-1">Generate, view, and export compliance reports</p>
        </div>
        <button
          onClick={handleGenerateReport}
          disabled={isGenerating}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-slate-900 dark:text-white rounded-xl font-medium transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2 disabled:opacity-50"
        >
          {isGenerating ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <FileBarChart className="w-5 h-5" />}
          {isGenerating ? "Generating..." : "New Report"}
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-xl flex items-center gap-4">
          <div className="p-4 bg-emerald-500/10 rounded-2xl text-emerald-400">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm text-slate-400 dark:text-slate-500 dark:text-slate-400 font-medium">IFRS 16 Status</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">Fully Compliant</p>
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-xl flex items-center gap-4">
          <div className="p-4 bg-indigo-500/10 rounded-2xl text-indigo-400">
            <FileText className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm text-slate-400 dark:text-slate-500 dark:text-slate-400 font-medium">Reports Generated</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{reports.length} This Year</p>
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-xl flex items-center gap-4">
          <div className="p-4 bg-rose-500/10 rounded-2xl text-rose-400">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm text-slate-400 dark:text-slate-500 dark:text-slate-400 font-medium">Pending Reviews</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">0 Reports</p>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-visible relative z-30">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Reports</h3>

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
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">Filter Reports</span>
                  {activeFilterCount > 0 && (
                    <button
                      onClick={clearFilters}
                      className="text-xs text-rose-500 hover:text-rose-400 flex items-center gap-1 transition-colors"
                    >
                      <X className="w-3 h-3" /> Clear all
                    </button>
                  )}
                </div>

                {/* Type Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Report Type</label>
                  <select
                    value={filterType}
                    onChange={e => setFilterType(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  >
                    <option value="">All Types</option>
                    {uniqueTypes.map(t => (
                      <option key={t} value={t}>{t}</option>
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
                            ? s === 'Generated'
                              ? 'bg-emerald-500 text-white border-emerald-500'
                              : s === 'Draft'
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

                {/* Compliance Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Compliance</label>
                  <div className="flex gap-2">
                    {[
                      { label: 'Passed', value: 'passed', color: 'emerald' },
                      { label: 'Warning', value: 'warning', color: 'amber' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setFilterCompliance(filterCompliance === opt.value ? '' : opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                          filterCompliance === opt.value
                            ? opt.color === 'emerald'
                              ? 'bg-emerald-500 text-white border-emerald-500'
                              : 'bg-amber-500 text-white border-amber-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    Showing <span className="font-semibold text-slate-700 dark:text-slate-300">{filteredReports.length}</span> of <span className="font-semibold text-slate-700 dark:text-slate-300">{reports.length}</span> reports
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
                <th className="px-6 py-4">Report Name</th>
                <th className="px-6 py-4">Period / Date</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Compliance</th>
                <th className="px-6 py-4 text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 dark:text-slate-500">
                    {reports.length === 0
                      ? 'No reports generated yet. Click "New Report" to create one.'
                      : 'No reports match your current filters.'}
                  </td>
                </tr>
              ) : (
                filteredReports.map((report, idx) => (
                <tr key={idx} className="hover:bg-slate-100/30 dark:hover:bg-slate-800/20 transition-colors group">
                  <td className="px-6 py-4 text-slate-900 dark:text-white font-medium flex items-center gap-3">
                    <FileText className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                    {report.name}
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-700 dark:text-slate-300">{report.date}</td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 bg-white dark:bg-slate-800 rounded-full text-xs text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/50">
                      {report.type}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      report.status === 'Generated' ? 'bg-emerald-500/10 text-emerald-400'
                      : report.status === 'Draft' ? 'bg-amber-500/10 text-amber-400'
                      : 'bg-rose-500/10 text-rose-400'
                    }`}>
                      {report.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {report.compliant ? (
                      <span className="flex items-center gap-1 text-emerald-400 text-xs font-medium"><CheckCircle2 className="w-4 h-4" /> Passed</span>
                    ) : (
                      <span className="flex items-center gap-1 text-amber-400 text-xs font-medium"><AlertCircle className="w-4 h-4" /> Warning</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right relative">
                    {activeMenu === report.id && (
                      <div className="fixed inset-0 z-40 cursor-default" onClick={(e) => { e.stopPropagation(); setActiveMenu(null); }} />
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === report.id ? null : report.id); }}
                      className="p-2 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-colors border border-indigo-500/20 shadow-sm shadow-indigo-500/10 relative z-50"
                    >
                      <Download className="w-4 h-4" />
                    </button>

                    {activeMenu === report.id && (
                      <div className="absolute right-8 top-10 w-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 overflow-hidden text-left flex flex-col">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleExport(report); }}
                          className="w-full px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left border-b border-slate-200 dark:border-slate-800"
                        >
                          Export as Excel
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if(confirm(`Are you sure you want to remove ${report.name}?`)) {
                              const updatedReports = reports.filter(r => r.id !== report.id);
                              setReports(updatedReports);
                              localStorage.setItem('reports', JSON.stringify(updatedReports));
                            }
                            setActiveMenu(null);
                          }}
                          className="w-full px-4 py-2.5 text-sm text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors text-left font-medium"
                        >
                          Remove Report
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
