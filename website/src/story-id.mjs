export const keyFor = c => c.importPath.endsWith('/html') && c.symbol==='Label' ? 'html/Label' : c.symbol;
export const storyId = c => ('tron-'+c.package.split('/')[1]+'-'+keyFor(c)).replaceAll('/','-').toLowerCase();
