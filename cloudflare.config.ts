import { createHash } from "node:crypto";
import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

const AGENT_TEST_TOKEN = "sqra-local-test-agent-token-v1";
const OPERATOR_TEST_TOKEN = "sqra-local-test-operator-token-v1";
const sha256 = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");

const policy = {
  version: "sqra-policy-0.5.0",
  request_ttl_seconds: 300,
  permit_ttl_seconds: 30,
  agents: {
    "demo-agent": {
      actions: ["read", "write", "send", "delete", "transfer"],
      destinations: ["sandbox:ledger"],
      classifications: ["public", "internal"]
    },
    "public-only-agent": {
      actions: ["read"],
      destinations: ["sandbox:ledger"],
      classifications: ["public"]
    }
  },
  destination_classification: { "sandbox:ledger": "internal" },
  auto_approve_actions: ["read"],
  auto_approve_classifications: ["public", "internal"],
  operator_approval_actions: ["write", "send", "delete", "transfer"]
};

export default defineConfig(({ mode }) => {
  const testMode = mode === "test";
  return {
    worker: {
      name: "mfr-sqra-policy-gate",
      entrypoint,
      compatibilityDate: "2026-12-19",
      compatibilityFlags: ["nodejs_compat"],
      observability: {
        enabled: true,
        logs: { enabled: true },
        traces: { enabled: true, headSamplingRate: 0.05 },
        issues: { enabled: true }
      },
      exports: {
        PolicyCoordinator: exports.durableObject({ storage: "sqlite" }),
        EvidenceVault: exports.durableObject({ storage: "sqlite" }),
        SandboxExecutor: exports.durableObject({ storage: "sqlite" }),
        SandboxLedger: exports.durableObject({ storage: "sqlite" }),
        SandboxVerifier: exports.durableObject({ storage: "sqlite" }),
        RootReplayLedger: exports.durableObject({ storage: "sqlite" })
      },
      env: {
        POLICY_JSON: bindings.text(JSON.stringify(policy)),
        ROOT_TRUST_REGISTRY_JSON: bindings.text(JSON.stringify({ version: 1, keys: [] })),
        SQRA_TEST_MODE: bindings.text(testMode ? "true" : "false"),
        AGENT_TOKEN_HASHES: testMode
          ? bindings.text(JSON.stringify({ "demo-agent": sha256(AGENT_TEST_TOKEN), "public-only-agent": sha256("sqra-local-public-only-agent-token-v1") }))
          : bindings.secret(),
        OPERATOR_TOKEN_HASHES: testMode
          ? bindings.text(JSON.stringify({ "sandbox-operator-01": sha256(OPERATOR_TEST_TOKEN) }))
          : bindings.secret(),
        PERMIT_SIGNING_SECRET: testMode
          ? bindings.text("local-test-only-signing-secret-do-not-deploy")
          : bindings.secret()
      }
    }
  };
});
