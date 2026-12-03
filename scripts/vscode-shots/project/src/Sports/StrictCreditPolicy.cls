/* StrictCreditPolicy.cls
   Refuses any order from a customer with open backorders. */

CLASS Sports.StrictCreditPolicy INHERITS Sports.CreditPolicy:
    METHOD OVERRIDE PUBLIC LOGICAL CanOrder (INPUT piCustNum AS INTEGER, INPUT pdAmount AS DECIMAL):
        IF CAN-FIND(FIRST Order WHERE Order.CustNum = piCustNum
                                  AND Order.OrderStatus = "Back Ordered") THEN
            RETURN FALSE.

        RETURN SUPER:CanOrder(piCustNum, pdAmount).
    END METHOD.
END CLASS.
