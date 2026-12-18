#!/usr/bin/env node
// The `syncrel` command. The code lives in dist-cli/, which `npm install` builds (the prepare script).
let cli;
try {
  cli = await import("../dist-cli/cli.js");
} catch {
  process.stderr.write("Syncrel's command line isn't built yet. Run npm install in the syncrel folder: it builds dist-cli/.\n");
  process.exit(1);
}
const io = {
  cwd: process.cwd(),
  out: (text) => process.stdout.write(text),
  err: (text) => process.stderr.write(text),
};
process.exitCode = await cli.run(process.argv.slice(2), io);
