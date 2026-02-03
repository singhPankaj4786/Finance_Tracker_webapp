# models/transaction.py
from sqlalchemy import (
    Column, Integer, String, DateTime,
    ForeignKey, Numeric
)
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    amount = Column(Numeric(10, 2), nullable=False)
    type = Column(String, nullable=False)  # INCOME | EXPENSE
    category = Column(String, nullable=False)
    description = Column(String, nullable=True)

    occurred_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User")
