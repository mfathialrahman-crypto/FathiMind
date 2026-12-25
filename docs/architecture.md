# Architecture

FathiMind is four repositories, one doctrine.

```mermaid
flowchart TD
  T[Host telemetry] --> H[HelixMind — measure]
  H -->|insights, events, health| M[MFR-Cognition — verify]
  M -->|decision object| A[AetherMind — reason]
  H -.->|optional sibling envelope| A
  A -->|recommendations, gaps| S[SovereignEvolution — evolve]
  M --> S
  H --> S
  S -->|next scored target| Dev[Human + Project Factory]
```

Solid arrows are active analysis paths. The optional Helix → Aether path is RFC-0002 (implemented): AetherMind may ingest local sibling envelopes when present.

## Layer contracts (intent)

### Event (HelixMind)

```json
{
  "id": "hex-signature",
  "timestamp": "ISO-8601",
  "generation": 32,
  "type": "resource_pressure",
  "severity": "warning",
  "confidence": 0.0,
  "signals": ["cpu", "memory", "load"],
  "explanation": "string"
}
```

### Decision (MFR-Cognition)

```json
{
  "timestamp": "ISO-8601",
  "status": "stable",
  "confidence": 0.85,
  "input": { "cpu": 0, "memory": 0, "disk": 0 },
  "evidence": ["string"],
  "anomalies": ["string"],
  "signature": "hex"
}
```

### Recommendation (AetherMind)

```json
{
  "action": "continue_normal_operations",
  "priority": "info",
  "reason": "string",
  "confidence": 0.8,
  "hypotheses": ["string"]
}
```

### Target (SovereignEvolution)

```json
{
  "id": "baseline-learning",
  "title": "string",
  "score": 2744,
  "description": "string"
}
```

These four objects are the shared language. Implementation of `shared-contracts` freezes them as versioned schemas under `schemas/`.

### Side-Effect Ledger (RFC-0003)

External mutating actions use an additional contract (`schemas/side_effect.schema.json`) that requires independent destination evidence for CONFIRMED and treats unproven outcomes as UNKNOWN (not auto-retryable). See `docs/side_effect_ledger.md`.

## Independent AI Verification System (IAVS)

IAVS is a cross-cutting assurance layer, not a fifth engine and not a provider integration. It reviews material outputs from any engine through atomic claims, traceable evidence, risk-based independent critique, deterministic tests, and human adjudication. It is read-only by default and has no production authority. Its operating specification, prompt pack, JSON record schema, policy validator, synthetic fixture, and regression tests are documented in the [IAVS specification](independent-ai-verification.md). External model providers are optional and remain disconnected unless the owner explicitly selects and authorizes them.

## Non-goals

- Merging the four repositories
- A single process that "does everything"
- Cosmetic README churn as evolution
- Storing personal data in traces
