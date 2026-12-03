/* credit-review.p
   Lists the customers that the credit policy would stop. */

USING Sports.*.

DEFINE VARIABLE oPolicy   AS ICreditPolicy NO-UNDO.
DEFINE VARIABLE dHeadroom AS DECIMAL       NO-UNDO.
DEFINE VARIABLE iStopped  AS INTEGER       NO-UNDO.

oPolicy = NEW StrictCreditPolicy().

FOR EACH Customer WHERE Customer.Country = "USA" NO-LOCK BY Customer.Name:
    dHeadroom = oPolicy:Headroom(Customer.CustNum).

    IF dHeadroom < 500 THEN DO:
        iStopped = iStopped + 1.
        DISPLAY Customer.CustNum Customer.Name dHeadroom WITH WIDTH 80.
    END.
END.

MESSAGE iStopped "customers would be stopped.".
