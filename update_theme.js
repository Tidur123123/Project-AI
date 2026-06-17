const fs = require('fs');
const path = require('path');

const walkSync = (dir, filelist = []) => {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const dirFile = path.join(dir, file);
    if (fs.statSync(dirFile).isDirectory()) {
      filelist = walkSync(dirFile, filelist);
    } else if (dirFile.endsWith('.tsx')) {
      filelist.push(dirFile);
    }
  }
  return filelist;
};

const map = {
  // Backgrounds
  'bg-slate-950': 'bg-white dark:bg-slate-950',
  'bg-slate-900': 'bg-slate-50 dark:bg-slate-900',
  'bg-slate-800': 'bg-white dark:bg-slate-800',
  'bg-slate-700': 'bg-slate-100 dark:bg-slate-700',
  'bg-slate-950/50': 'bg-white/80 dark:bg-slate-950/50',
  'bg-slate-900/50': 'bg-slate-50/50 dark:bg-slate-900/50',
  'bg-slate-900/80': 'bg-white/80 dark:bg-slate-900/80',
  'bg-slate-800/50': 'bg-slate-100/50 dark:bg-slate-800/50',
  'bg-slate-800/30': 'bg-slate-100/80 dark:bg-slate-800/30',
  'bg-slate-800/20': 'bg-slate-100/50 dark:bg-slate-800/20',
  'hover:bg-slate-900': 'hover:bg-slate-50 dark:hover:bg-slate-900',
  'hover:bg-slate-800': 'hover:bg-slate-100 dark:hover:bg-slate-800',
  'hover:bg-slate-700': 'hover:bg-slate-200 dark:hover:bg-slate-700',
  'hover:bg-slate-800/50': 'hover:bg-slate-100/80 dark:hover:bg-slate-800/50',
  'hover:bg-slate-800/30': 'hover:bg-slate-100/50 dark:hover:bg-slate-800/30',
  'hover:bg-slate-800/20': 'hover:bg-slate-100/30 dark:hover:bg-slate-800/20',

  // Borders
  'border-slate-800': 'border-slate-200 dark:border-slate-800',
  'border-slate-700': 'border-slate-300 dark:border-slate-700',
  'border-slate-700/50': 'border-slate-200 dark:border-slate-700/50',
  'divide-slate-800/50': 'divide-slate-200 dark:divide-slate-800/50',
  'divide-slate-800': 'divide-slate-200 dark:divide-slate-800',

  // Text
  'text-white': 'text-slate-900 dark:text-white',
  'text-slate-50': 'text-slate-900 dark:text-slate-50',
  'text-slate-200': 'text-slate-800 dark:text-slate-200',
  'text-slate-300': 'text-slate-700 dark:text-slate-300',
  'text-slate-400': 'text-slate-500 dark:text-slate-400',
  'text-slate-500': 'text-slate-400 dark:text-slate-500',
  'text-slate-600': 'text-slate-400 dark:text-slate-600',
  'hover:text-white': 'hover:text-slate-900 dark:hover:text-white',
  'hover:text-slate-200': 'hover:text-slate-800 dark:hover:text-slate-200',

  // Gradients
  'from-slate-900': 'from-white dark:from-slate-900',
  'to-slate-800': 'to-slate-50 dark:to-slate-800',
  'from-white': 'from-slate-900 dark:from-white',
};

const files = walkSync(path.join(__dirname, 'app'));

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;
  
  // Sort keys by length descending to prevent partial replacements (e.g. bg-slate-900 before bg-slate-900/50)
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);

  for (const key of keys) {
    const val = map[key];
    // Need to use regex to match whole class names only, checking boundaries
    const regex = new RegExp(`(?<![a-zA-Z0-9:-])` + key.replace(/\//g, '\\/') + `(?![a-zA-Z0-9:-])`, 'g');
    
    // We only replace if the target doesn't already contain `dark:` next to it, to be safe.
    // However, a simple replace is fine if we haven't run this script before.
    content = content.replace(regex, val);
  }

  if (content !== originalContent) {
    fs.writeFileSync(file, content);
    console.log(`Updated ${file}`);
  }
}
