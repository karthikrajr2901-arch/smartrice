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
  let original = content;

  // For variables enclosed in ${...} or {...}
  content = content.replace(/\$\{([^}]+\.price)\.toFixed\(2\)\}/g, '{formatPrice($1)}');
  content = content.replace(/\$\{([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)?)\.toFixed\(2\)\}/g, '{formatPrice($1)}');
  content = content.replace(/\{([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)?)\.toFixed\(2\)\}/g, '{formatPrice($1)}');
  content = content.replace(/\$\{([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)?)\}/g, (match, p1) => {
    // Only if it's prefixed by $ like $${price} or inside something that expects price
    return match;
  });

  // Replace hardcoded $ values like $45.00 -> ₹45.00
  content = content.replace(/\$(\d+(?:,\d+)*(?:\.\d+)?)/g, '₹$1');
  
  // Clean up any remaining $ prefixes before {formatPrice...} (e.g., ${formatPrice(subtotal)})
  content = content.replace(/\$\{formatPrice\(/g, '{formatPrice(');
  content = content.replace(/>\$\{/g, '>{');

  // Replace references to $ in strings (e.g. Budget ($3 - $5/kg) )
  content = content.replace(/\$([0-9]+)/g, '₹$1');

  // Add import if formatPrice is used and not already imported
  if (content.includes('formatPrice(') && !content.includes('formatPrice')) {
      let depth = file.split(path.sep).length - 2;
      let pathPrefix = '../'.repeat(Math.max(1, depth));
      if (depth === 0) pathPrefix = './';
      content = content.replace(/import [^;]+;/, `$&\\nimport { formatPrice } from '${pathPrefix}utils/currency';`);
  }

  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log('Updated ' + file);
  }
}
