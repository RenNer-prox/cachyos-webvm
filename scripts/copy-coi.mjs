import { copyFile, mkdir } from "node:fs/promises";

await mkdir("public", { recursive: true });
await copyFile("node_modules/coi-serviceworker/coi-serviceworker.min.js", "public/coi-serviceworker.min.js");
console.log("Prepared cross-origin isolation service worker.");
