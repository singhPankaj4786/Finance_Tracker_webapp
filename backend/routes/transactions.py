# routes/transactions.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime

from database import get_db
from security import get_current_user
from models import Transaction
from schemas import TransactionCreate, TransactionResponse

router = APIRouter(
    prefix="/transactions",
    tags=["Transactions"]
)

ALLOWED_CATEGORIES = {
    "food",
    "bills",
    "travel",
    "salary",
    "other"
}


@router.post("", response_model=TransactionResponse)
def create_transaction(
    data: TransactionCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    if data.category.lower() not in ALLOWED_CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category")

    if data.type not in ["INCOME", "EXPENSE"]:
        raise HTTPException(status_code=400, detail="Invalid transaction type")

    occurred_at = datetime.combine(
        data.occurred_date,
        datetime.now().time()
    )

    description = (
        data.description
        if data.description
        else f"This {data.type.lower()} is for {data.category}"
    )

    tx = Transaction(
        user_id=current_user.id,
        amount=data.amount,
        type=data.type,
        category=data.category.lower(),
        description=description,
        occurred_at=occurred_at,
    )

    db.add(tx)
    db.commit()
    db.refresh(tx)
    return tx


@router.get("", response_model=list[TransactionResponse])
def list_transactions(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    return (
        db.query(Transaction)
        .filter(Transaction.user_id == current_user.id)
        .order_by(Transaction.occurred_at.desc())
        .all()
    )


@router.put("/{transaction_id}")
def update_transaction(
    transaction_id: int,
    data: TransactionCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    tx = db.query(Transaction).filter(
        Transaction.id == transaction_id,
        Transaction.user_id == current_user.id
    ).first()

    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if data.category.lower() not in ALLOWED_CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category")

    tx.amount = data.amount
    tx.type = data.type
    tx.category = data.category.lower()
    tx.description = (
        data.description
        if data.description
        else f"This {data.type.lower()} is for {data.category}"
    )

    tx.occurred_at = datetime.combine(
        data.occurred_date,
        datetime.now().time()
    )

    db.commit()
    return {"message": "Transaction updated"}


@router.delete("/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    tx = db.query(Transaction).filter(
        Transaction.id == transaction_id,
        Transaction.user_id == current_user.id
    ).first()

    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    db.delete(tx)
    db.commit()
    return {"message": "Transaction deleted"}
