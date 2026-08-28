const { exec } = require('child_process');

const key = process.argv[2];

if (!key) {
  console.error("Error: Please provide your VMusic Developer API key.");
  console.log("\nUsage:\n  npm run vmusic <api_key>\n");
  console.log("Example:\n  npm run vmusic vd_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\n");
  process.exit(1);
}

if (!key.startsWith('vd_') || key.length !== 35) {
  console.error("Error: Invalid API Key format. It must start with 'vd_' and be exactly 35 characters long.");
  process.exit(1);
}

const url = `https://sc-one-tawny.vercel.app/?key=${key}`;
console.log(`\n🚀 Launching VMusic with Developer API Key...\n🔗 URL: ${url}\n`);

const startCmd = process.platform === 'win32' ? `start "" "${url}"` : 
                 process.platform === 'darwin' ? `open "${url}"` : 
                 `xdg-open "${url}"`;

exec(startCmd, (err) => {
  if (err) {
    console.error("Failed to open browser automatically. Please open the link manually in your browser.");
  }
});
