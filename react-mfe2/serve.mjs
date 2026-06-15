import { runEsBuildBuilder } from "@softarc/native-federation-esbuild";
import { createServer } from "http";
import { readFileSync, existsSync, mkdirSync } from "fs";
import { join, extname } from "path";

const PORT = 3002;
const DIST = "./dist";

const MIME = {
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".json": "application/json",
  ".html": "text/html",
  ".css": "text/css",
};

mkdirSync(DIST, { recursive: true });
console.log("Building federation artifacts...");

await runEsBuildBuilder("./federation.config.js", {
  workspaceRoot: process.cwd(),
  outputPath: DIST,
  tsConfig: "tsconfig.json",
  verbose: false,
  watch: process.argv.includes("--watch"),
  dev: true,
});

createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "*");

  const urlPath = req.url?.split("?")[0] ?? "/";
  const filePath = join(DIST, urlPath === "/" ? "index.html" : urlPath);

  if (existsSync(filePath)) {
    const ext = extname(filePath);
    res.writeHead(200, { "Content-Type": MIME[ext] ?? "text/plain" });
    res.end(readFileSync(filePath));
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
}).listen(PORT, () => {
  console.log(`react-mfe2 federation server: http://localhost:${PORT}`);
  console.log(`remoteEntry.json: http://localhost:${PORT}/remoteEntry.json`);
});
