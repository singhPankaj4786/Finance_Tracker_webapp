from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from security import get_current_user
from models import UserSettings
from schemas import SettingsResponse, SettingsUpdate

router = APIRouter(
    prefix="/settings",
    tags=["Settings"]
)

@router.get("", response_model=SettingsResponse)
def get_settings(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    settings = db.query(UserSettings).filter(
        UserSettings.user_id == current_user.id
    ).first()

    # First-time user → create default settings
    if not settings:
        settings = UserSettings(
            user_id=current_user.id,
            monthly_budget=0
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)

    return settings

@router.put("", response_model=SettingsResponse)
def update_settings(
    data: SettingsUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    settings = db.query(UserSettings).filter(
        UserSettings.user_id == current_user.id
    ).first()

    if not settings:
        settings = UserSettings(user_id=current_user.id)
        db.add(settings)

    settings.monthly_budget = data.monthly_budget
    db.commit()
    db.refresh(settings)

    return settings
