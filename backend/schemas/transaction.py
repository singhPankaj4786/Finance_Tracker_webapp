# schemas/transaction.py
from pydantic import BaseModel, Field
from decimal import Decimal
from datetime import date, datetime


class TransactionCreate(BaseModel):
    amount: Decimal = Field(gt=0)
    type: str                    # INCOME | EXPENSE
    category: str                # food, bills, travel, salary, other
    description: str | None = None
    occurred_date: date          # 👈 user selects DATE only


class TransactionResponse(BaseModel):
    id: int
    amount: Decimal
    type: str
    category: str
    description: str | None
    occurred_at: datetime        # 👈 system-controlled datetime

    class Config:
        from_attributes = True
