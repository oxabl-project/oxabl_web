/* CreditPolicy.cls
   The standard policy: an order fits when it stays under the credit limit. */

USING Sports.ICreditPolicy.

CLASS Sports.CreditPolicy IMPLEMENTS ICreditPolicy:
    DEFINE PUBLIC PROPERTY Tolerance AS DECIMAL NO-UNDO INITIAL 0
        GET.
        SET.

    METHOD PUBLIC LOGICAL CanOrder (INPUT piCustNum AS INTEGER, INPUT pdAmount AS DECIMAL):
        RETURN Headroom(piCustNum) >= pdAmount.
    END METHOD.

    METHOD PUBLIC DECIMAL Headroom (INPUT piCustNum AS INTEGER):
        DEFINE BUFFER bCustomer FOR Customer.

        FIND bCustomer WHERE bCustomer.CustNum = piCustNum NO-LOCK NO-ERROR.
        IF NOT AVAILABLE bCustomer THEN
            RETURN 0.

        RETURN bCustomer.CreditLimit + Tolerance - bCustomer.Balance.
    END METHOD.
END CLASS.
