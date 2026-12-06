from typing import Annotated, cast
from uuid import NAMESPACE_URL, UUID, uuid5

import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt.exceptions import PyJWKClientConnectionError

from app.core.config import Settings

bearer = HTTPBearer(auto_error=False)


class ClerkVerifier:
    def __init__(self, config: Settings) -> None:
        self.issuer = config.clerk_issuer
        self.audience = config.clerk_audience
        self.origins = frozenset(config.cors_origins)
        self.subjects = frozenset(config.clerk_allowed_subjects)
        self.key = config.clerk_jwt_key
        self.jwks = (
            jwt.PyJWKClient(f"{self.issuer}/.well-known/jwks.json", timeout=3, lifespan=300)
            if self.issuer and not self.key
            else None
        )

    def verify(self, token: str) -> UUID:
        if not self.issuer or not self.origins or not self.subjects:
            raise HTTPException(503, "Private workspace is not configured")
        try:
            if self.key:
                key = self.key
            elif self.jwks:
                key = self.jwks.get_signing_key_from_jwt(token)
            else:
                raise HTTPException(503, "Sign-in is unavailable")
            claims = jwt.decode(
                token,
                key,
                algorithms=["RS256"],
                issuer=self.issuer,
                audience=self.audience,
                options={
                    "require": ["exp", "iat", "nbf", "iss", "sub", "azp", "sid"],
                    "verify_aud": self.audience is not None,
                },
                leeway=5,
            )
        except PyJWKClientConnectionError as error:
            raise HTTPException(503, "Sign-in is temporarily unavailable") from error
        except jwt.PyJWTError as error:
            raise HTTPException(
                401, "Session is invalid", {"WWW-Authenticate": "Bearer"}
            ) from error

        party = claims["azp"]
        subject = claims["sub"]
        session = claims["sid"]
        if (
            not isinstance(subject, str)
            or not subject
            or not isinstance(party, str)
            or party not in self.origins
            or not isinstance(session, str)
            or not session
            or claims.get("sts") not in (None, "active")
            or (self.audience is None and "aud" in claims)
        ):
            raise HTTPException(401, "Session is invalid", {"WWW-Authenticate": "Bearer"})
        if subject not in self.subjects:
            raise HTTPException(403, "This account has not been invited")
        return uuid5(NAMESPACE_URL, f"{self.issuer}/users/{subject}")


def current_owner(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> UUID:
    if credentials is None:
        raise HTTPException(401, "Sign in to continue", {"WWW-Authenticate": "Bearer"})
    verifier = cast(ClerkVerifier, request.app.state.clerk)
    return verifier.verify(credentials.credentials)


Owner = Annotated[UUID, Depends(current_owner)]
