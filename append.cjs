const fs = require('fs');
let f = fs.readFileSync('src/services/api.js', 'utf8');
f += `\n
export const getHealth = async () => {
  const response = await fetch(\`\${API_URL}/health\`);

  if (!response.ok) {
    throw new Error("Backend request failed");
  }

  return response.json();
};\n`;
fs.writeFileSync('src/services/api.js', f);
