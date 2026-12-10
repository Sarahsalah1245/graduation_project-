## What this PR does

<!-- Reference every ID implemented: F-, US-, FR-, screen (C-/M-/A-/V-), SEC-, TC- -->
- Sprint:
- Implements:
- Tests executed (TC IDs and result):

## Security checklist (`Security_issues.md` 7.1 – required)

- [ ] 1. New endpoint/socket event: role check and object-level check present? Negative test added?
- [ ] 2. Response includes location, phone, documents or other sensitive fields? Entitlement checked per role and status?
- [ ] 3. All inputs validated by schema; unknown fields rejected?
- [ ] 4. Queries parameterized?
- [ ] 5. Anything logged that could contain PII, tokens or coordinates?
- [ ] 6. New user-visible text rendered safely (admin panel) and localised (AR/EN)?
- [ ] 7. State change done through the state machine with a conditional update? Retry-safe (idempotent)?
- [ ] 8. New dependency checked for known vulnerabilities and licence?
- [ ] 9. New configuration value (limit, lifetime) documented and defaulted safely?

## Definition of Done (`Implementation.md` 5.4)

- [ ] Acceptance criteria of included stories pass; TC cases recorded in `docs/PROGRESS.md`
- [ ] No new decision taken in code (ambiguities added to `docs/DECISIONS.md`)
- [ ] Security-relevant operations emit security events; new services expose metrics
