"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, Database } from 'lucide-react';

export default function AddAsset() {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    cost: '',
    residualValue: '',
    date: new Date().toISOString().split('T')[0],
    category: 'IT Equipment',
    method: 'Straight Line',
    usefulLife: '5'
  });

  const handleSave = () => {
    if (!formData.name || !formData.cost || !formData.date || !formData.usefulLife) {
      alert("Please fill in all required fields (Name, Cost, Date, Useful Life).");
      return;
    }

    setIsSaving(true);
    setTimeout(() => {
      const existingAssets = JSON.parse(localStorage.getItem('assets') || '[]');
      const newAsset = {
        id: `AST-${Math.floor(1000 + Math.random() * 9000)}`,
        name: formData.name,
        category: formData.category,
        cost: `Rp ${Number(formData.cost).toLocaleString('id-ID')}`,
        date: formData.date,
        residualValue: `Rp ${Number(formData.residualValue || 0).toLocaleString('id-ID')}`,
        method: formData.method,
        usefulLife: parseInt(formData.usefulLife) || 5,
        status: 'Active'
      };
      localStorage.setItem('assets', JSON.stringify([newAsset, ...existingAssets]));
      router.push('/assets');
    }, 600);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Add New Asset</h2>
        <p className="text-slate-400 dark:text-slate-500 mt-1">Enter asset details manually to register it in the system.</p>
      </div>

      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl">
        <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-400" />
          Asset Information
        </h3>

        <div className="space-y-5">
          <InputGroup 
            label="Asset Name *" 
            value={formData.name} 
            onChange={(v: string) => setFormData({...formData, name: v})} 
            placeholder="e.g. MacBook Pro M3"
          />
          
          <div className="grid grid-cols-2 gap-5">
            <InputGroup 
              label="Acquisition Cost (Rp) *" 
              value={formData.cost} 
              type="number" 
              onChange={(v: string) => setFormData({...formData, cost: v})} 
              placeholder="15000000"
            />
            <InputGroup 
              label="Residual Value (Rp)" 
              value={formData.residualValue} 
              type="number" 
              onChange={(v: string) => setFormData({...formData, residualValue: v})} 
              placeholder="2000000"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-5">
            <InputGroup 
              label="Purchase Date *" 
              value={formData.date} 
              type="date" 
              onChange={(v: string) => setFormData({...formData, date: v})} 
            />
            <InputGroup 
              label="Useful Life (Years) *" 
              value={formData.usefulLife} 
              type="number" 
              onChange={(v: string) => setFormData({...formData, usefulLife: v})} 
            />
          </div>
          
          <div className="grid grid-cols-2 gap-5">
            <SelectGroup 
              label="Depreciation Method *" 
              value={formData.method} 
              onChange={(v: string) => setFormData({...formData, method: v})} 
              options={[
                'Straight Line',
                'Double Declining Balance'
              ]}
            />
            <SelectGroup 
              label="Asset Category" 
              value={formData.category} 
              onChange={(v: string) => setFormData({...formData, category: v})} 
              options={[
                'IT Equipment',
                'Office Furniture',
                'Vehicles - Cars',
                'Vehicles - Motor Bikes',
                'Vehicles - Bikes',
                'Vehicles - Ships',
                'Vehicles - Helicopters',
                'Heavy Machinery',
                'Real Estate'
              ]}
            />
          </div>

          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="w-full mt-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/20 transition-all flex justify-center items-center gap-2 disabled:opacity-50"
          >
            {isSaving ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <CheckCircle className="w-5 h-5" />} 
            {isSaving ? 'Saving...' : 'Save Asset'}
          </button>
        </div>
      </div>
    </div>
  );
}

function InputGroup({ label, value, type = "text", placeholder, onChange }: any) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 dark:text-slate-500 mb-1">{label}</label>
      <input 
        type={type} 
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange && onChange(e.target.value)}
        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
      />
    </div>
  );
}

function SelectGroup({ label, value, options, onChange }: any) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 dark:text-slate-500 mb-1">{label}</label>
      <select 
        value={value}
        onChange={(e) => onChange && onChange(e.target.value)}
        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all appearance-none"
      >
        {options.map((opt: string) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}
