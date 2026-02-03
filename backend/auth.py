# auth.py

from datetime import datetime, timedelta
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from database import get_db
from models import User
import os
from dotenv import load_dotenv
# -------------------------------------------------------------------
# JWT CONFIGURATION
# -------------------------------------------------------------------

# IMPORTANT:
# In production, this must come from environment variables

load_dotenv()
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES"))

# -------------------------------------------------------------------
# PASSWORD HASHING SETUP
# -------------------------------------------------------------------

# bcrypt is slow by design -> good for security
pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)

# -------------------------------------------------------------------
# OAUTH2 TOKEN EXTRACTION
# -------------------------------------------------------------------

# This tells FastAPI:
# "Read token from Authorization: Bearer <token>"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# -------------------------------------------------------------------
# PASSWORD HELPERS
# -------------------------------------------------------------------

def hash_password(password: str) -> str:
    """
    Hash a plain-text password.
    This is one-way. You can never get the original password back.
    """
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Compare plain password with stored hashed password.
    """
    return pwd_context.verify(plain_password, hashed_password)

# -------------------------------------------------------------------
# JWT TOKEN CREATION
# -------------------------------------------------------------------

def create_access_token(data: dict) -> str:
    """
    Create a JWT access token with expiration.
    """
    to_encode = data.copy()

    expire = datetime.utcnow() + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    # 'exp' is a standard JWT claim
    to_encode.update({"exp": expire})

    encoded_jwt = jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return encoded_jwt

# -------------------------------------------------------------------
# CURRENT USER DEPENDENCY (CORE AUTH LOGIC)
# -------------------------------------------------------------------

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    """
    Dependency that:
    - extracts JWT from request
    - validates it
    - loads the user from database
    """

    # Generic error — do NOT leak details
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        # Decode token and validate signature + expiry
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        # Extract user ID from token
        user_id: Optional[str] = payload.get("sub")

        if user_id is None:
            raise credentials_exception

    except JWTError:
        # Covers expired token, tampered token, invalid signature
        raise credentials_exception

    # Load user from database
    user = db.query(User).filter(User.id == int(user_id)).first()

    if user is None:
        # Token valid but user no longer exists
        raise credentials_exception

    return user
