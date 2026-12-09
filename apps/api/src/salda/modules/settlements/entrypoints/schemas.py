from pydantic import BaseModel, Field


class ObligationInput(BaseModel):
    debtor: str = Field(min_length=1, max_length=60)
    creditor: str = Field(min_length=1, max_length=60)
    amount_cents: int = Field(gt=0, le=100_000_000)


class OptimizeRequest(BaseModel):
    obligations: list[ObligationInput] = Field(min_length=1, max_length=40)


class ExpenseInput(BaseModel):
    payer: str = Field(min_length=1, max_length=60)
    amount_cents: int = Field(gt=0, le=100_000_000)
    label: str = Field(default="Gasto compartido", max_length=60)


class SplitExpensesRequest(BaseModel):
    participants: list[str] = Field(min_length=2, max_length=20)
    expenses: list[ExpenseInput] = Field(min_length=1, max_length=40)
