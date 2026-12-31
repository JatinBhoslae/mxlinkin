const { spawnSync } = require("node:child_process");
const path = require("node:path");

function runComprehensiveSeed() {
  const projectRoot = path.resolve(__dirname, "..");
  const seedPath = path.resolve(__dirname, "seed-comprehensive.ts");

  console.log("🌱 Running comprehensive demo seed...");

  const result = spawnSync("npx", ["tsx", seedPath], {
    cwd: projectRoot,
    stdio: "inherit",
    env: process.env,
  });

  if (result.error) {
    console.error("❌ Failed to execute comprehensive seed:", result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    console.error(`❌ Comprehensive seed exited with code ${result.status}`);
    process.exit(result.status ?? 1);
  }

  console.log("✅ Comprehensive demo seed completed.");
}

runComprehensiveSeed();
