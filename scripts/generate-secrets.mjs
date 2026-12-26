import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile, chmod } from "node:fs/promises";
import { resolve } from "node:path";

const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const token = () => randomBytes(32).toString("base64url");
const agentToken = token();
const operatorToken = token();
const signingSecret = randomBytes(32).toString("base64url");
const dir = resolve(".local");

await mkdir(dir, { recursive: true, mode: 0o700 });
const secrets = {
  AGENT_TOKEN_HASHES: JSON.stringify({ "demo-agent": sha256(agentToken) }),
  OPERATOR_TOKEN_HASH: sha256(operatorToken),
  PERMIT_SIGNING_SECRET: signingSecret
};
const credentialText = [
  "MFR-SQRA Policy Gate — ONE-TIME CREDENTIALS",
  "Store these tokens securely. They are not retained by the application.",
  "",
  "DEMO_AGENT_ID=demo-agent",
  "DEMO_AGENT_TOKEN=" + agentToken,
  "OPERATOR_TOKEN=" + operatorToken,
  "",
  "Deploy with: cf deploy --secrets-file .local/cloudflare-secrets.json",
  "Keep this file private and delete it after securely storing the bearer tokens."
].join("\n");

await writeFile(resolve(dir, "cloudflare-secrets.json"), JSON.stringify(secrets, null, 2) + "\n", { mode: 0o600, flag: "wx" });
await writeFile(resolve(dir, "credentials.txt"), credentialText + "\n", { mode: 0o600, flag: "wx" });
await chmod(dir, 0o700);
console.log("Created owner-only .local/cloudflare-secrets.json and .local/credentials.txt.");
console.log("Store bearer tokens securely. Never paste them into chat, issues, or source files.");
