const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else if (file.endsWith('.jsx')) {
            results.push(file);
        }
    });
    return results;
}

const files = walk('src');
for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  if (content.includes('formatPrice(') && !content.includes('import { formatPrice }')) {
      let depth = file.split(path.sep).length - 2;
      let pathPrefix = '../'.repeat(Math.max(1, depth));
      if (depth === 0) pathPrefix = './';
      // Find last import
      const imports = content.match(/import .*?;/g);
      if (imports && imports.length > 0) {
          const lastImport = imports[imports.length - 1];
          content = content.replace(lastImport, lastImport + `\nimport { formatPrice } from '${pathPrefix}utils/currency';`);
      } else {
          content = `import { formatPrice } from '${pathPrefix}utils/currency';\n` + content;
      }
      fs.writeFileSync(file, content);
      console.log('Added import to ' + file);
  }
}
