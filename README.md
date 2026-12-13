# NovaPay: Banking made simple.

A demo digital banking web app inspired by modern Pakistani fintech apps.
**Everything is a simulation.** No real money, cards, banks, SMS or ID checks are involved.

## How to run
1. Keep the files in this folder structure.
2. Open `index.html` in Firefox, Chrome or any modern browser. No install or server needed.

## Folder structure
```
NovaPay/
├── index.html        Page structure (what is on the screen)
├── style.css         Look and layout (colors, cards, dark mode, mobile layout)
├── script.js         Behaviour (login, payments, cards, PINs, receipts)
├── assets/
│   ├── images/       Put your own pictures here
│   └── icons/        logo.svg (page icon)
└── README.md
```

## How HTML, CSS and JavaScript work together
- **HTML** creates the elements: buttons, forms, cards, tables.
- **CSS** styles them. Colors are variables at the top, so dark mode only swaps a few values.
- **JavaScript** listens for clicks, checks form input, and redraws the page.
  One object `S` holds all demo data. `addTx()` is the only function that changes money,
  so the dashboard, history, charts and receipts always agree.

## Features
- Sign up and log in, with a 3-step demo verification: CNIC and bank details, mobile OTP, device check
- Dashboard with hide/show balance, spending summary and monthly chart
- Cards: Classic (VISA), Gold (Mastercard), PayPak, with freeze, show/copy details,
  a daily spending limit slider and a card PIN
- Payments: send money (searchable Pakistani bank list, IBAN or account number), add money,
  mobile top-up, bills, QR pay
- Transactions: search, income/expense filter, receipts, CSV text and print-to-PDF
- Light and dark mode, toasts, loading spinners, help FAQ, mobile bottom navigation

## Privacy and safety
- Use made-up CNIC, bank and phone numbers.
- Passwords are checked but never saved. CNIC, IBAN and PINs are kept only as masked or hashed values.
- Data lives in your browser's localStorage. "Reset demo data" in Settings clears the balance and history.

## Test these flows
1. Create account, then finish the 3 verification steps (the OTP is shown on screen).
2. Send money: pick a bank, enter an IBAN, confirm, then open the receipt.
3. Cards: switch to Gold, add a PIN, drag the limit, then try a payment above it.
4. Transactions: search "bill", filter Expenses, copy the CSV.

## Ideas for next steps
Real backend and authentication, real SMS OTP, Chart.js charts, notifications page, QR scanning.
