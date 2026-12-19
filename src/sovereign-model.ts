export const ROOT_RESERVED_ACTIONS = [
  "merge_main", "deploy_production", "delete_permanently", "grant_admin",
  "change_security_policy", "transfer_asset", "close_project", "change_strategy",
  "appoint_root", "disable_governance"
] as const;
export type RootReservedAction = typeof ROOT_RESERVED_ACTIONS[number];

export const AUTHORITY_MODEL = [
  { role: "root_authority", level: 0, may: ["authorize_reserved_decisions", "set_strategy", "change_ownership"], mayNot: ["delegate_root_to_agents"] },
  { role: "sovereign_core", level: 1, may: ["research", "reason", "plan", "prioritize", "propose"], mayNot: ["authorize_reserved_decisions", "execute_operations"] },
  { role: "mfr_sqra", level: 2, may: ["inspect", "audit", "evaluate_quality", "score_risk", "recommend_remediation"], mayNot: ["self_approve", "execute_project_changes"] },
  { role: "policy_gate", level: 3, may: ["evaluate_policy", "deny", "issue_scoped_permits"], mayNot: ["set_strategy", "self_grant_permissions"] },
  { role: "fathimind_orchestrator", level: 4, may: ["coordinate_projects", "route_tasks", "track_workflows"], mayNot: ["override_governance", "authorize_reserved_decisions"] },
  { role: "specialist_authorities", level: 5, may: ["produce_scoped_findings", "run_domain_checks"], mayNot: ["expand_own_scope", "authorize_reserved_decisions"] },
  { role: "agent_executor", level: 6, may: ["execute_delegated_scope"], mayNot: ["self_approve", "change_policy", "expand_scope"] }
] as const;

export const AUTONOMOUS_SAFE_CAPABILITIES = [
  "research", "read_authorized_data", "analyze", "test", "document",
  "static_analysis", "isolated_branch_changes", "reversible_fixes"
] as const;

export function isRootReservedAction(action: string): action is RootReservedAction {
  return (ROOT_RESERVED_ACTIONS as readonly string[]).includes(action);
}