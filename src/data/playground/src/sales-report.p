/* sales-report.p
   Totals the orders of each sales rep. The layout is a mess on purpose:
   press Format and oxabl indents it. */
define variable dTotal as decimal no-undo.



DEFINE VARIABLE iOrders   AS INTEGER NO-UNDO .
for each SalesRep no-lock ,
  each Order where Order.SalesRep = SalesRep.SalesRep no-lock
       break by SalesRep.SalesRep :
if first-of(SalesRep.SalesRep) then assign dTotal = 0 iOrders = 0.
      for each OrderLine of Order no-lock:
   dTotal = dTotal + OrderLine.ExtendedPrice.
            end.
  iOrders = iOrders + 1.
        IF LAST-OF(SalesRep.SalesRep) THEN
  display SalesRep.RepName iOrders dTotal format ">>>,>>9.99".
end.
