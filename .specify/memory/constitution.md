<!--
Sync Impact Report:
- Version change: Initial template → 1.0.0
- Added principles:
  1. Code Quality Standards (TypeScript严格模式、ESLint+Prettier、约定式提交、JSDoc)
  2. Testing Requirements (Unit/Integration必做、E2E关键链路、CI管道)
  3. User Experience Consistency (液态玻璃UI、主题切换、响应式、Diff确认)
  4. Performance Standards (分页索引、API P95<200ms、连接池、幂等)
  5. Security & Audit Controls (RBAC、审计跟踪、二次确认、90天保留)
- Added sections: Quality Gates, Development Process
- Templates requiring updates: ✅ updated (.specify/templates/plan-template.md, .specify/templates/tasks-template.md)
- Follow-up TODOs: None - all placeholders filled, templates aligned
-->

# GM Tool Constitution

## Core Principles

### I. Code Quality Standards
TypeScript MUST use strict mode. ESLint and Prettier MUST be enforced. All commits MUST follow conventional commit format. Each module MUST maintain single responsibility. All public methods and models MUST include JSDoc documentation.

*Rationale: Strict quality standards prevent technical debt and ensure long-term maintainability of the GM tool codebase.*

### II. Testing Requirements
Every feature MUST have either Unit or Integration tests (minimum). Critical user paths MUST include End-to-End tests. All Pull Requests MUST pass CI pipeline with all checks green: lint, build, test, and e2e.

*Rationale: Comprehensive testing prevents regressions and ensures reliability of the GM tool in production environments.*

### III. User Experience Consistency
UI MUST implement liquid glass visual design. Dark and light themes MUST be available with seamless switching. All interfaces MUST be responsive. Data modifications MUST show field-level diff preview and require double confirmation. Field and column visibility MUST be configurable per user needs.

*Rationale: Consistent UX reduces cognitive load and prevents accidental data modifications in the GM tool.*

### IV. Performance Standards
Lists MUST implement pagination with necessary database indexing. API response times MUST maintain P95 latency under 200ms. Database operations MUST use connection pooling and transactions. All write operations MUST be idempotent.

*Rationale: Performance directly impacts user productivity and system scalability for GM tool operations.*

### V. Security & Audit Controls
Role-Based Access Control (RBAC) MUST enforce viewer/editor/admin permissions. All write operations MUST generate audit records containing: before/after state, rollback SQL, idempotency key, and reason. High-risk and high-value operations MUST require double confirmation. Audit trails MUST be traceable for minimum 90 days.

*Rationale: Security and auditability are critical for data integrity and compliance in enterprise GM tool deployments.*

## Quality Gates

All code changes MUST pass automated quality gates including TypeScript compilation, linting, formatting validation, and comprehensive test coverage. Manual reviews MUST verify constitutional compliance before merge approval.

## Development Process

Development follows baseinfo module-first approach for the GM tool. Each feature implementation MUST include proper error handling, loading states, and accessibility compliance. Database schema changes MUST include migration scripts and rollback procedures.

## Governance

This Constitution supersedes all other development practices for the GM tool project. Constitutional amendments require documented rationale, stakeholder approval, and existing code migration plan. All Pull Request reviews MUST verify compliance with these principles before approval.

Violations of security, performance, or audit requirements constitute blocking issues that prevent production deployment.

**Version**: 1.0.0 | **Ratified**: 2025-09-24 | **Last Amended**: 2025-09-24