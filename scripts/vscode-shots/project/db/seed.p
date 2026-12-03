DISABLE TRIGGERS FOR LOAD OF Customer.
DISABLE TRIGGERS FOR LOAD OF Item.
DISABLE TRIGGERS FOR LOAD OF Order.
DISABLE TRIGGERS FOR LOAD OF OrderLine.
DEFINE VARIABLE cNames  AS CHARACTER NO-UNDO INITIAL
    "Lift Line Skiing,Urpon Frisbee,Hoops Croquet Co.,Go Fishing Ltd,Match Point Tennis,Fanatical Athletes,Aerobics Valine Ky,Game Set Match,Pihtiputaan Pyora,Just Joggers Limited,Keilailu ja Biljardi,Surf Lautaveikkoset".
DEFINE VARIABLE cPhones AS CHARACTER NO-UNDO INITIAL
    "603 555 0101,603 555 0142,617 555 0188,603 555 0177,212 555 0133,603 555 0119,617 555 0150,603 555 0166,358 555 0101,44 555 0172,358 555 0124,358 555 0193".
DEFINE VARIABLE cItems  AS CHARACTER NO-UNDO INITIAL
    "Fins,Tennis Racquet,Golf Balls,Ski Poles,Frisbee,Running Shoes,Swim Goggles,Croquet Set".
DEFINE VARIABLE i AS INTEGER NO-UNDO.
DEFINE VARIABLE j AS INTEGER NO-UNDO.

DO TRANSACTION:
    DO i = 1 TO NUM-ENTRIES(cNames):
        CREATE Customer.
        ASSIGN Customer.CustNum = i
               Customer.Name = ENTRY(i, cNames)
               Customer.Phone = ENTRY(i, cPhones)
               Customer.Country = (IF i < 9 THEN "USA" ELSE "Finland")
               Customer.CreditLimit = 1500 + i * 500
               Customer.Balance = (i * 937) MODULO 6000.
    END.
    DO i = 1 TO NUM-ENTRIES(cItems):
        CREATE Item.
        ASSIGN Item.Itemnum = i
               Item.ItemName = ENTRY(i, cItems)
               Item.Price = 9.95 + i * 7
               Item.Onhand = (i * 13) MODULO 40
               Item.ReOrder = 20
               Item.Allocated = i * 2.
    END.
    DO i = 1 TO 24:
        CREATE Order.
        ASSIGN Order.Ordernum = i
               Order.CustNum = (i MODULO 12) + 1
               Order.OrderDate = DATE(11, 1, 2026) + i
               Order.OrderStatus = (IF i MODULO 3 = 0 THEN "Shipped" ELSE "Ordered").
        DO j = 1 TO (i MODULO 4) + 1:
            CREATE OrderLine.
            ASSIGN OrderLine.Ordernum = i
                   OrderLine.Linenum = j
                   OrderLine.Itemnum = ((i + j) MODULO 8) + 1
                   OrderLine.Qty = j * 3
                   OrderLine.Price = 9.95 + OrderLine.Itemnum * 7
                   OrderLine.Discount = (IF j = 2 THEN 10 ELSE 0)
                   OrderLine.ExtendedPrice = OrderLine.Qty * OrderLine.Price.
        END.
    END.
END.
