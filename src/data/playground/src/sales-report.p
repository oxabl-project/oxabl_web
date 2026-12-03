/* sales-report.p
   Totals the orders of each sales rep. The layout is a mess on purpose:
   press Format and oxabl indents it. */

DEFINE VARIABLE dTotal AS DECIMAL NO-UNDO.
DEFINE VARIABLE iOrders AS INTEGER NO-UNDO.



FOR EACH SalesRep NO-LOCK,
  EACH Order WHERE Order.SalesRep = SalesRep.SalesRep NO-LOCK
  BREAK BY SalesRep.SalesRep:
IF FIRST-OF(SalesRep.SalesRep) THEN ASSIGN dTotal = 0 iOrders = 0.
      FOR EACH OrderLine OF Order NO-LOCK:
  dTotal = dTotal + OrderLine.ExtendedPrice.
          END.
   iOrders = iOrders + 1.
 IF LAST-OF(SalesRep.SalesRep) THEN
DISPLAY SalesRep.RepName iOrders dTotal FORMAT ">>>,>>9.99".
END.
