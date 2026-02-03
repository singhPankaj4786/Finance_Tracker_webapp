from pydantic import BaseModel
from decimal import Decimal

class SummaryResponse(BaseModel):
    total_income: Decimal
    total_expense: Decimal
    balance: Decimal
