# Testing Strategy

> **Status: Placeholder**
>
> This document will be completed by **Person A (Prompt 11 output)**.
>
> It will document the full testing strategy for the printer SDK, including
> unit, integration, contract, and end-to-end test approaches.

## Sections (to be completed)

### Testing Pyramid
- Unit tests (fast, no I/O, mock everything)
- Integration tests (MockAdapter, no hardware)
- Contract tests (adapter behavioural contract)
- End-to-end tests (real hardware, CI/CD gating)

### Unit Test Coverage Targets
- Minimum 80% line coverage (enforced by jest.config.js)
- 100% branch coverage for mapper validation paths
- 100% branch coverage for use-case validation paths

### MockPrinterAdapter Usage
- How to configure delays for fast test runs
- How to simulate error conditions (paper-out, connection failure)
- How to assert on callLog for interaction testing

### Contract Test Pattern
- How to run AdapterContract.test.ts against a new adapter
- What the contract guarantees and what it does not

### Integration Test Approach
- Full pipeline: mapper → use-case → MockAdapter → event assertion
- How to seed realistic test data

### Native Layer Testing
- Android: Robolectric unit tests for Java transport/adapter
- Android: Espresso instrumented tests for USB flow
- Windows: MSTest unit tests for C# transport/adapter
- Hardware-in-the-loop tests (manual, documented checklist)

### CI/CD Integration
- Running tests in GitHub Actions / Azure DevOps
- Coverage reporting with Codecov or SonarQube
- Flaky test handling for timing-sensitive mock tests
