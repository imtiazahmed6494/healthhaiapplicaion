# Sign-in and session renewal

```mermaid
sequenceDiagram
    participant B as React app
    participant A as Django API
    participant D as PostgreSQL
    B->>A: POST /api/auth/login/ (email, password, role)
    A->>D: Check password hash
    A-->>B: Access token (body), refresh token (HttpOnly cookie)
    B->>A: Request with access token
    A-->>B: The signed-in user's data
    Note over B,A: After a reload or 15 minutes
    B->>A: POST /api/auth/refresh/ (cookie)
    A->>D: Check token is not revoked and account is active
    A-->>B: New access token
    B->>A: POST /api/auth/logout/ (cookie)
    A->>D: Revoke refresh token
    A-->>B: Cookie removed
```
