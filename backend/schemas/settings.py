from pydantic import BaseModel, Field
from decimal import Decimal

class SettingsResponse(BaseModel):
    monthly_budget: Decimal

    class Config:
        from_attributes = True


class SettingsUpdate(BaseModel):
    monthly_budget: Decimal = Field(gt=0)
