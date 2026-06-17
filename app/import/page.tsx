"use client";
import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { FileSpreadsheet, Search, ArrowUpDown, BrainCircuit, Database } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function ImportData() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [sheetData, setSheetData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{key: string, direction: 'asc' | 'desc'} | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>, drop?: boolean) => {
    let uploadedFile: File | null = null;
    if (drop && (e as React.DragEvent<HTMLDivElement>).dataTransfer) {
      e.preventDefault();
      uploadedFile = (e as React.DragEvent<HTMLDivElement>).dataTransfer.files[0];
    } else if (e.target && (e.target as HTMLInputElement).files) {
      uploadedFile = (e.target as HTMLInputElement).files![0];
    }
    
    if (!uploadedFile) return;
    setFile(uploadedFile);
    processFile(uploadedFile);
  };

  const handleImport = () => {
    setIsImporting(true);
    
    setTimeout(() => {
      const existingAssets = JSON.parse(localStorage.getItem('assets') || '[]');
      
      const newAssets = filteredAndSortedData.map((row, index) => {
        const keys = Object.keys(row);
        const vals = Object.values(row);
        
        let costStr = "0";
        let resStr = "0";
        let parsedDate = new Date().toISOString().split('T')[0];
        let life = 5;
        let method = 'Straight Line';
        let name = `Imported Asset ${index + 1}`;
        let category = 'IT Equipment';

        // 1. Find Method
        const methodStr = vals.find(v => typeof v === 'string' && (v.toLowerCase().includes('straight') || v.toLowerCase().includes('double') || v.toLowerCase().includes('declining') || v.toLowerCase().includes('ganda') || v.toLowerCase().includes('menurun') || v.toLowerCase().includes('garis lurus')));
        if (methodStr) {
           const m = String(methodStr).toLowerCase();
           if (m.includes('double') || m.includes('declining') || m.includes('ganda') || m.includes('menurun')) {
             method = 'Double Declining Balance';
           }
        }

        // 2. Find Name (String that isn't a method, date, or empty)
        const nameCol = keys.find(k => k.toLowerCase().includes('name') || k.toLowerCase().includes('nama') || k.toLowerCase().includes('asset') || k.toLowerCase().includes('barang'));
        if (nameCol && row[nameCol] && isNaN(Number(row[nameCol]))) {
          name = String(row[nameCol]);
        } else {
           const strVals = vals.filter(v => typeof v === 'string' && v.trim() !== '' && !String(v).match(/\b(19|20)\d{2}[-/]\d{1,2}[-/]\d{1,2}\b/) && !String(v).match(/\b\d{1,2}[-/]\d{1,2}[-/](19|20)\d{2}\b/) && String(v) !== methodStr);
           if (strVals.length > 0) name = String(strVals[0]);
        }

        // 3. Parse Numbers and Dates from values
        const currentYear = new Date().getFullYear();
        const numbers = vals.map(v => {
           if (typeof v === 'number') {
             // Check if it's an Excel serial date
             if (v > 30000 && v < 60000) {
                const d = new Date(Math.round((v - 25569) * 86400 * 1000));
                if (!isNaN(d.getTime())) parsedDate = d.toISOString().split('T')[0];
                return null;
             }
             return v;
           }
           if (typeof v === 'string') {
             // Check if it's a date string
             const dateMatch = v.match(/\b(19|20)\d{2}[-/]\d{1,2}[-/]\d{1,2}\b/) || v.match(/\b\d{1,2}[-/]\d{1,2}[-/](19|20)\d{2}\b/);
             if (dateMatch) {
               const d = new Date(v);
               if (!isNaN(d.getTime())) parsedDate = d.toISOString().split('T')[0];
               return null; 
             }
             // Strip non-digits to find costs/years
             const num = parseInt(v.replace(/[^0-9]/g, ""), 10);
             return isNaN(num) ? null : num;
           }
           return null;
        }).filter(n => n !== null) as number[];

        // Sort numbers descending to assign Cost > Residual > Year > Life
        numbers.sort((a, b) => b - a);
        
        // Largest number is usually Cost
        if (numbers.length > 0) costStr = String(numbers[0]);
        
        // Second largest is Residual (if > 3000)
        if (numbers.length > 1 && numbers[1] > 3000) resStr = String(numbers[1]);

        // Find Year (number between 1970 and currentYear)
        const yearNum = numbers.find(n => n >= 1970 && n <= currentYear);
        if (yearNum && parsedDate === new Date().toISOString().split('T')[0]) {
           parsedDate = `${yearNum}-01-01`;
        }

        // Find Useful Life (number between 1 and 50)
        const lifeNum = numbers.find(n => n > 0 && n <= 50);
        if (lifeNum) life = lifeNum;

        return {
          id: `AST-${Math.floor(1000 + Math.random() * 9000)}`,
          name,
          category,
          cost: `Rp ${Number(costStr).toLocaleString('id-ID')}`,
          residualValue: `Rp ${Number(resStr).toLocaleString('id-ID')}`,
          date: parsedDate,
          usefulLife: life,
          method,
          status: 'Active'
        };
      });

      localStorage.setItem('assets', JSON.stringify([...existingAssets, ...newAssets]));
      setIsImporting(false);
      router.push('/assets');
    }, 1000);
  };

  const processFile = (file: File) => {
    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: 'array' });
      setWorkbook(wb);
      const firstSheet = wb.SheetNames[0];
      setSelectedSheet(firstSheet);
      loadSheetData(wb, firstSheet);
      setIsProcessing(false);
    };
    reader.readAsArrayBuffer(file);
  };

  const loadSheetData = (wb: XLSX.WorkBook, sheetName: string) => {
    const ws = wb.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(ws, { defval: "" });
    if (data.length > 0) {
      setHeaders(Object.keys(data[0] as object));
    } else {
      setHeaders([]);
    }
    setSheetData(data);
  };

  const handleSheetChange = (sheet: string) => {
    setSelectedSheet(sheet);
    if (workbook) loadSheetData(workbook, sheet);
  };

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredAndSortedData = useMemo(() => {
    let sortableItems = [...sheetData];
    if (searchTerm) {
      sortableItems = sortableItems.filter((item) => {
        return Object.values(item).some((val) => 
          String(val).toLowerCase().includes(searchTerm.toLowerCase())
        );
      });
    }
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
        if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [sheetData, searchTerm, sortConfig]);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Import & Analyze Data</h2>
        <p className="text-slate-400 dark:text-slate-500 dark:text-slate-400 mt-1">Upload Excel (.xlsx) or CSV files to extract, process, and analyze records.</p>
      </div>

      {!workbook ? (
        <div 
          className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-3xl p-16 flex flex-col items-center justify-center text-center bg-slate-50/50 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer group relative"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => handleFileUpload(e, true)}
        >
          <input 
            type="file" 
            accept=".xlsx, .xls, .csv" 
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={(e) => handleFileUpload(e)}
          />
          <div className="w-20 h-20 bg-indigo-500/10 text-indigo-400 rounded-3xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            {isProcessing ? <BrainCircuit className="w-10 h-10 animate-pulse" /> : <FileSpreadsheet className="w-10 h-10" />}
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{isProcessing ? 'Processing spreadsheet...' : 'Drag & Drop your Spreadsheet'}</h3>
          <p className="text-slate-400 dark:text-slate-500 max-w-md">Supports .xlsx and .csv files. We'll automatically extract headers and validate the data structure for analysis.</p>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg">
            <div className="flex items-center gap-3 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 hide-scrollbar">
              {workbook.SheetNames.map((sheet) => (
                <button
                  key={sheet}
                  onClick={() => handleSheetChange(sheet)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    selectedSheet === sheet 
                      ? 'bg-indigo-600 text-slate-900 dark:text-white shadow-md shadow-indigo-500/20' 
                      : 'bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {sheet}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="relative w-full md:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input 
                  type="text" 
                  placeholder="Search across all columns..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                />
              </div>
              <button 
                onClick={() => { setWorkbook(null); setFile(null); setSheetData([]); setHeaders([]); setSearchTerm(''); }}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-all whitespace-nowrap"
              >
                Upload New
              </button>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto max-h-[600px]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-white dark:bg-slate-950/80 sticky top-0 z-10 backdrop-blur-md">
                  <tr>
                    {headers.map((header, idx) => (
                      <th 
                        key={idx} 
                        className="p-4 text-xs font-semibold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase tracking-wider cursor-pointer hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition-colors whitespace-nowrap border-b border-slate-200 dark:border-slate-800"
                        onClick={() => handleSort(header)}
                      >
                        <div className="flex items-center gap-2">
                          {header}
                          <ArrowUpDown className="w-3 h-3 text-slate-400 dark:text-slate-600" />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
                  {filteredAndSortedData.length > 0 ? (
                    filteredAndSortedData.map((row, rowIdx) => (
                      <tr key={rowIdx} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition-colors group">
                        {headers.map((header, colIdx) => (
                          <td key={colIdx} className="p-4 text-sm text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {row[header] !== undefined && row[header] !== null ? String(row[header]) : <span className="text-slate-400 dark:text-slate-600">-</span>}
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={headers.length || 1} className="p-12 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <Search className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-3" />
                          <p className="text-slate-400 dark:text-slate-500 dark:text-slate-400 font-medium">No records found matching your search.</p>
                          <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Try adjusting your filters or search term.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="bg-white dark:bg-slate-950 p-4 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-slate-400 dark:text-slate-500 dark:text-slate-400">
              <p>Showing <span className="text-slate-900 dark:text-white font-medium">{filteredAndSortedData.length}</span> of <span className="text-slate-900 dark:text-white font-medium">{sheetData.length}</span> records in <span className="text-slate-900 dark:text-white font-medium">{selectedSheet}</span></p>
              {filteredAndSortedData.length > 0 && (
                <button 
                  onClick={handleImport}
                  disabled={isImporting}
                  className="flex items-center gap-2 px-5 py-2 bg-indigo-500 hover:bg-indigo-400 text-slate-900 dark:text-white rounded-xl transition-all font-medium shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Database className={`w-4 h-4 ${isImporting ? 'animate-pulse' : ''}`} /> 
                  {isImporting ? 'Importing...' : 'Process & Import Data'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
