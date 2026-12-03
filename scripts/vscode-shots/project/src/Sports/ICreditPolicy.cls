/* ICreditPolicy.cls
   Decides whether a customer may place another order. */

INTERFACE Sports.ICreditPolicy:
    METHOD PUBLIC LOGICAL CanOrder (INPUT piCustNum AS INTEGER, INPUT pdAmount AS DECIMAL).

    METHOD PUBLIC DECIMAL Headroom (INPUT piCustNum AS INTEGER).
END INTERFACE.
