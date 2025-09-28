# app/services/units.py
from decimal import Decimal, getcontext
getcontext().prec = 60

DECIMALS = 18  # your token

def from_wei_str(wei: int | str, decimals: int = DECIMALS) -> str:
    d = Decimal(int(wei)) / (Decimal(10) ** decimals)
    # plain string, no scientific notation
    s = format(d, 'f')
    # trim trailing zeros
    return s.rstrip('0').rstrip('.') if '.' in s else s