# Demo script (3 to 5 minutes)

A walkthrough of the deployed demo for the assessment video. Timings are a guide; the whole
run is about four minutes at a steady pace. Everything below uses throwaway test data only:
the Dojah sandbox identity values, a made-up salary, made-up wallet and beneficiary names and
the sandbox's test bank account. Never type a real BVN, NIN, bank account or personal details.

Before recording:

- Open the live URL in a fresh private window at a 1440 px wide viewport.
- Have a second, narrow window (360 px wide, or the browser's device toolbar) ready for the
  mobile segment.
- Use a new email address you can read (the verification code arrives by email).
- Make sure `VITE_ENABLE_SIMULATION=true` is set on the deployment so the "Simulate salary
  credit" control is visible.

## 0:00 Landing and sign-up (about 45 seconds)

1. Start on the landing page. Point out the hero (matches the Figma frame) and the two calls
   to action. Click **Get started**.
2. Fill the sign-up form: first name `Ada`, last name `Okafor`, your test email. Submit.
3. On "Please check your email", enter the six-digit code from the email. Mention that a code
   is invalidated after five wrong attempts and that resend is available.
4. Set a password: the checklist under the field turns green as each requirement is met.
5. The welcome modal appears. Click **Continue to KYC**.

## 0:45 KYC verification (about 45 seconds)

6. Profile step: country **Nigeria**, phone `08030000000`. Continue.
7. Identity step: choose **BVN** and enter the Dojah sandbox value `22222222222`. Say out loud
   that this is a sandbox test value, not a real BVN. Continue.
8. Liveness step: allow the camera and capture, or use **Upload a photo** with any test image.
   Submit.
9. The "Identity Approved" modal shows. Click **Continue to Setup Checklist**.

## 1:30 Dashboard and setup (about 30 seconds)

10. On the dashboard, point out the four stat cards (salary balance with the eye toggle and
    masked account number, split allocation, total in wallets, expected next split run), the
    setup checklist and the cash-flow chart. Click **View Account Details** and show the copy
    button for the virtual salary account, then close the modal with Escape.
11. The "Configure your Salary Partitions" modal opens. Step 1, Income: employer
    `Example Ltd`, monthly salary `600000`, payday `25`. Save.

## 2:00 Wallets, a beneficiary and rules (about 60 seconds)

12. Step 2, Wallets: create **Savings** (category Savings, target `1000000`). Save. Mention
    that a target is informational and does not lock funds. (Outside the setup modal, the Create
    Wallet and Add Beneficiary modals also offer **Save and create split rule**, which jumps
    straight to the rule form with that destination selected.)
13. Step 3, Recipients: add **Mum** (category Family), pick the sandbox test bank and enter
    the test account number `0123456789`. The account name resolves automatically after the
    tenth digit. Save.
14. Step 4, Rules. Create rule **Savings first**: destination the Savings wallet, fixed amount
    `150000`, priority 1. Note the "Planned split" card updating.
15. Create a second rule **Family support**: beneficiary Mum, percentage `10`. Then edit it and
    try `90` percent: the form blocks it with "This rule would exceed your salary by ₦X"
    before any request is sent. Set it back to `10` and save. Show the summary card: ₦150,000
    plus 10 % of ₦600,000, and the remainder that stays in the salary account.

## 3:00 Salary credit and a split run (about 40 seconds)

16. Back on the dashboard, open **Simulate salary credit** (labelled as a sandbox control),
    enter `600000` and confirm. The balance updates.
17. Go to **Split Rules** and click **Run split now**. The confirmation modal lists the rules in
    priority order with the estimated amounts. Confirm. The result modal shows each
    allocation, and the wallets panel and balance refresh. If a rule had not fitted the balance
    it would be listed as skipped with "insufficient funds" rather than paid in part.

## 3:40 Transactions, receipt, settings, notifications (about 40 seconds)

18. Open **Transactions**. Filter to **Wallet**, then open the ₦150,000 allocation row. The
    receipt modal shows the reference, destination, timestamp and status; click **Export
    receipt** to show the print dialog, then cancel. Click **Export Statement CSV** to download
    the statement.
19. Open the bell: the notifications page lists "Salary received" and "Split completed" with a
    link into the ledger; mark all as read.
20. Open **Settings**: change the expected payday, toggle an email notification, and show the
    masked salary account number with its copy button and the "Change password" modal (cancel
    it).

## 4:20 Mobile view (about 20 seconds)

21. Switch to the 360 px window on the dashboard: the navigation collapses to the bottom tab
    pill, the stat cards stack, the chart scrolls horizontally, and the transaction table
    becomes a card list. Open a receipt to show the bottom-sheet modal, close it, and sign out
    from the avatar menu.

## If something goes wrong

- Camera blocked: use the upload fallback on the liveness step.
- Sandbox slow or 5xx: every data panel has its own **Retry**; say so and retry on camera.
- Rule rejected with 409 "destination already has a rule": each wallet or beneficiary can have
  one rule; edit the existing one instead.
