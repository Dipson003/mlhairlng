# ML Hairline – Quality Wigs, Affordable Luxury

Brand-new multi-page e-commerce website (replaces the old single-page site).
Previous version is preserved in Git history at commit `30c38ea0938b36d9eb1002a9c21f838b10860021`.

## Pages
`index.html` home · `shop.html` · `product.html?id=…` · `collections.html` · `cart.html` ·
`checkout.html` · `wishlist.html` · `pay-small-small.html` (instalments) · `account.html`
(customer dashboard + receipt upload) · `track-order.html` · `journal.html` · `about.html` ·
`contact.html` · `faq.html` · `policies.html` · `404.html`

## Admin (owner only)
**`admin.html`** — completely separate page, own login/layout, never linked from the store.
Vercel (auto-deploys from GitHub main; GitHub Pages kept as backup): `https://mlhairlng-market.vercel.app/admin.html`
Store: `https://mlhairlng-market.vercel.app/`

Log in with the owner Supabase account (must pass the `is_admin` database check).
Admin covers: dashboard, products, categories, orders + status + WhatsApp, instalments
(overdue/due + WhatsApp reminders), payment verification (confirm/reject receipts),
customers + instalment approval, promos, reviews, journal, hero slides, ML Status
(homepage status circles — label/caption/photo/link/active/order, stored in
settings content, no extra table), transformations,
brands, subscribers, policies/pages, and settings (WhatsApp, bank transfer, delivery fees,
Pay Small Small rules, banner/popup).

## Architecture
- No build step. Static HTML/CSS/JS (`assets/style.css`, `assets/app.js`, `assets/admin.js`),
  GitHub Pages compatible, relative links.
- Data: existing Supabase project (products, categories, hero slides, testimonials, posts,
  pages, settings, orders, payments, installments, profiles). `assets/config.js` holds the
  public Supabase URL/publishable key plus a real-data fallback so the store still renders
  if the network fails. Never put a service-role/secret key in this repo.
- Cart/wishlist: browser localStorage. Theme: light (white dominant, Royal Navy #0B2A5B + blue #155EEF + amber #F59E0B CTA) + dark
  (dark navy), saved per visitor.
- Orders: `place_order` RPC with direct `orders` insert fallback, then WhatsApp confirmation.
  No fake card payment — Paystack is not connected yet; checkout says so honestly.
- Pay Small Small: signed-in + approved customers (`profiles.instalment_ok`), minimum order
  and deposit % from settings (currently ₦10,000 / 30%), up to 8 weekly / 6 monthly payments
  after deposit, dated schedule + agreement at checkout, `place_instalment_order` RPC,
  bank transfer + receipt upload to the `payment-proofs` bucket, admin verification via
  `confirm_payment` / `reject_payment` / `record_payment`, order released after full payment.

## Enable GitHub Pages
Repo → Settings → Pages → Build and deployment: **Deploy from a branch** → Branch `main`,
folder `/ (root)` → Save. Wait a few minutes, then open the store and admin URLs above.
For a custom domain later: Settings → Pages → Custom domain, then add the DNS records
GitHub shows at your domain registrar.

## Owner checklist
- [ ] Enable GitHub Pages (above) and test store + `admin.html` login.
- [ ] Confirm bank transfer details in Admin → Settings.
- [ ] Decide Pay Small Small grace period and cancellation/refund deduction; update Terms.
- [ ] Confirm delivery fees for more states / worldwide, and returns policy wording.
- [ ] Set up Paystack for card payments, then ask Muse to connect it (never share secret keys in chat).
- [ ] Add fuller product specs per unit (texture, lace, length, density, grams, cap) and more
      photos/video (lace macro, ends, inside cap, movement clip) in Admin → Products.
- [ ] Approve trusted customers for instalments in Admin → Customers.
- [ ] Custom domain + business email when ready; add analytics/Search Console.

## v8 (2026-12-20, owner-approved)
- Compact ML monogram logo in header/footer/admin/favicon/preloader.
- Standard checkout: steps, delivery/payment cards, promo, sticky mobile order bar and collapsible summary; real instalment/currency logic preserved.
- World-class admin: grouped sidebar, topbar search/notifications/profile, real KPI/chart/recent-orders dashboard (computed from Supabase, no example numbers).
- Display: Fresh Leaf #1E7A4C stays; ivory light, warm brown-black dark, soft rounded cards, floating pill nav, red discount.
- ML Assistant customer centre: small round logo button, smart FAQ/recommendations from real products, WhatsApp handoff; settings in Admin → ML Assistant (`settings.content.ml_assistant`, no SQL). Phase 2 true AI needs a secure backend — never put an AI key in frontend code.

## v10 (2026-12-20) — ML Marketplace Phase 1
Switch completely to universal multi-vendor marketplace: everybody can sell
(electronics, phones, fashion, beauty, home, anything legal). ML Hairline is the
official store inside (products with no seller). Homepage motion, universal
categories, shop filters/recommended/deals/recently viewed, Sell on ML with
strict KYC, Seller Centre (own products/orders pipeline/earnings), post product
with moderation, super-admin sellers/KYC + product moderation + commission by
category (Electronics/Phones/Computing/Groceries 5%, Home/Appliances/Sports/
Baby/Automotive/Other 8%, Fashion/Beauty & Hair 10%, editable), cart split by
seller, seller-or-ML delivery, escrow-or-direct payment checkout.
Database: owner runs workspace/your_files/ml-marketplace/ML-MARKETPLACE-COMPLETE.sql
once in Supabase SQL Editor. Before that, seller registration/product drafts are
saved pending on-device with WhatsApp onboarding; no fake listings are shown.

## v11 (2026-12-20, owner chosen)
- Royal Navy + Amber palette live: white dominant, navy #0B2A5B structure, blue #155EEF accents, amber #F59E0B CTA, red discount-only, dark-navy dark mode. Green brand removed; WhatsApp keeps its own green.

## v12 (2026-12-20, owner approved)
Dense grouped homepage (Most Viewed, Most Popular, Kids & Toys, Bags, Clothes,
Shoes, Phones & Electronics, Beauty & Hair, Home; See-all per section;
phone 2 / laptop 4 / desktop 6 columns), Track Order map (seller → ML hub →
buyer, ETA, timeline, escrow confirm; example route labelled, live GPS needs
rider/logistics connection), instalments/Pay Small Small removed completely
from UI (legacy orders archive/read-only; pay-small-small.html redirects to
shop), and prominent Super Admin “Verify Sellers & Products” queue with
pending badges, KYC/product approve-reject-edit and users board suspend.
