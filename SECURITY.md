# Secure coding notes for reviewers

This is the admin panel for Alpha10. It handles customer identity data and money actions,
so review every change against the list below.

Learning material (free): https://au.apisec.ai/courses. Start with "API Security
Fundamentals", then "OWASP API Top 10 & Beyond!".

## Review checklist

**Access control (OWASP API1, API5)**
- `RoleGuard` and hidden menu items only change what the browser shows. The Admin API
  must check the role and the record on every request.
- A new page that shows or changes data is wrapped in the right `RoleGuard`.

**Authentication (API2)**
- Never log, print or put a token, password, OTP, BVN or NIN in a URL.
- Money and identity actions (approve, reject, suspend) need a confirmation step.

**Data exposure (API3)**
- Show only the fields the screen needs. Mask BVN and similar identifiers.
- Do not copy real customer data into code, tests, fixtures or screenshots.

**Input and output**
- Do not use `dangerouslySetInnerHTML` or `eval`.
- Links that open a new tab use `rel="noopener noreferrer"`.
- Build query strings with `URLSearchParams`, not string joining.

**Secrets and dependencies**
- No keys or passwords in the repository. `.env*` files stay ignored.
- Run `npm audit` before a release.
