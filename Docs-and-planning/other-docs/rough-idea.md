
## Rough idea

- Database for everything
- pos integration
- super admin portal
- inventory management
- warehouse and retail shop inventory
- tax calculation
- daily report
- autometic price increament for retail and wholesale
- ~~barcode scanner integration~~
- sales report, analytics, dashboard
- roles like super admin, admin, manager, cashier, importer, etc.
- payment gateway integration(pinelabs machine)
- mobile app integration(for product scanning possibly)
- 


### questions

1. Do you want a desktop app for the retail systems? it will much better long term to keep retail things totally seperate from the central inventory database. That application will work much faster for checkouts than a webpage, and in case of crash/browser close/browser-tab close, we wont lose any data. We can use a delayed sync to update the retail store local inventory database, and the central inventory database. We can also build a website version for the phase 1 build, then we can create a desktop version later.
2. In the retail shops, are we going to use something like a payment machine for card and upi payments, or is it going to be like paying on a website? we will need to manually enter card details and turn the pc screen towards the customer for upi payments in case it is the later option.
3. how will we get the data if we scan the qr code via an app? is it transferred online through cloud, or the phone is going to be connected via bluetooth/wifi/wired to the billing computer?
4. In the central inventory how many other roles do you need? only a general idea should suffice, we will add more roles as needed. (roles mean login accounts privilege categories, like admin, super admin, manager, stock handler, accountant etc.)
5. what type of server do we have for deployment of the code? I need to know machine specification, operating system, whether it is already being used as a server or do I need to set everything up from scratch?
   
    If it is not set up as a server, then tell me if it is a desktop computer turned server or actual server rack server with proper network management? 

6. Do you have a domain, or should I create the phase 1 for a domainless server?


### Answers

1. web app for now later we have to do exe
2. upi and cash, qr code generated with pinelabs machine and paid through that, we need to connect payment machine and our database 
3. phone app will be connected to server and update realtime
4. super admin, admin
5. need to provide system specificationfor a server
6. no domain for now, will set it up later