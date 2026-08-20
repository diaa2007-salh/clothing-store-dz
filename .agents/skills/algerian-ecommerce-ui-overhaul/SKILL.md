---
name: algerian-ecommerce-ui-overhaul
description: 'Overhaul an Algerian clothing e-commerce storefront in Next.js with premium, conversion-focused UI/UX. Use for Arabic RTL mobile-first shopping flows, Algerian COD checkout, wilaya and commune delivery selection, DZD pricing, shipping calculators, product cards, trust signals, WhatsApp support, and Tailwind/Lucide design-system work.'
argument-hint: '[store area or page to improve]'
user-invocable: true
---

# Algerian E-commerce UI Overhaul

## Outcome

Produce a production-ready, mobile-first storefront experience for Algerian shoppers. Preserve the existing app architecture and business rules while improving conversion, clarity, trust, and checkout completion. Implement the requested slice rather than stopping at a visual proposal.

## Use When

- Redesigning a clothing or fashion storefront for the Algerian market
- Improving an Arabic RTL Next.js App Router shopping experience
- Adding or refining cash-on-delivery checkout
- Building wilaya, commune, delivery-method, or DZD shipping UX
- Reworking product cards, cart flows, navigation, trust signals, or support CTAs
- Auditing responsive Tailwind UI for conversion and usability

## Procedure

### 1. Establish the local baseline

1. Identify the target route and its nearest owning components before editing.
2. Read the existing layout, global styles, data models, cart state, checkout components, shipping-rate API, and relevant tests.
3. Record the current RTL direction, typography, color tokens, icon library, responsive breakpoints, and server/client boundaries.
4. State one local hypothesis about the current conversion or usability problem and one cheap check that could disconfirm it.
5. Reuse existing domain data and components. Do not invent a second cart, shipping model, or authorization path.

### 2. Define the experience slice

Choose the smallest coherent slice that satisfies the request. Typical order:

1. Global shell: announcement bar, header, search entry point, cart badge/drawer, mobile bottom navigation.
2. Discovery: product cards, image hover/toggle, DZD prices, sale and limited-stock badges, size quick selectors.
3. Purchase: product-page express COD form with name, phone, wilaya, commune, delivery method, and calculated fee.
4. Confidence: shipping calculator, reviews/social proof, guarantees, and floating support action.
5. Responsive and accessibility polish across the touched routes.

If the user asks for only one slice, do not refactor unrelated surfaces.

### 3. Apply the design direction

- Keep the interface Arabic-first and RTL unless the existing product explicitly supports another direction.
- Use an Arabic-friendly sans-serif such as Tajawal or El Messiri only after checking the current font loading strategy.
- Prefer a restrained neutral palette with one high-contrast primary CTA. Define or reuse CSS variables instead of scattering colors.
- Use stable dimensions for cards, controls, product media, bottom navigation, and form fields so dynamic content cannot shift the layout.
- Use Lucide icons where the project already has the library; provide accessible labels/tooltips for unfamiliar icon-only controls.
- Keep copy concise and local: DZD (`د.ج`), delivery to 58 wilayas, payment on delivery (`الدفع عند الاستلام`), exchange guarantee (`ضمان التبديل`), and limited stock (`كمية محدودة`).
- Use subtle, purposeful motion for entry, image transitions, and state changes. Respect `prefers-reduced-motion`.
- Do not use decorative card nesting, generic marketing hero layouts, low-contrast text, or a purple-heavy palette.

### 4. Implement the storefront shell

Add or refine these behaviors only where they fit the current routing structure:

- Sticky announcement bar with truthful value propositions such as fast delivery, COD, and exchange policy.
- Header with recognizable logo, search control, wishlist affordance if supported, and cart drawer badge.
- Search preview should be keyboard accessible and must not block navigation on small screens.
- Mobile bottom navigation for home, categories, search, and cart; account for safe-area insets and active-route state.
- Ensure the main content is not hidden behind sticky or fixed elements.

### 5. Implement product discovery and selection

- Show current price in DZD and the original price only when there is a real discount.
- Add sale/discount badges from actual product data, not hard-coded claims.
- Add limited-stock messaging only when inventory supports it; never create false urgency.
- Use a stable image frame and an alternate image on hover or an intentional touch interaction when a second image exists.
- Make size quick selectors usable with keyboard and screen readers, and preserve the selected variant when adding to cart.
- Keep product-card CTA behavior consistent with the existing cart store and product availability rules.

### 6. Implement express COD checkout

Use the existing product page, server action, API route, and Prisma contracts where available. Keep validation on both client and server.

Required fields:

- Full name: `الاسم واللقب`
- Algerian phone number: `رقم الهاتف`, normalized and validated by existing phone helpers when available
- Wilaya: select from the canonical 58-wilaya data source
- Commune: filter or validate against the selected wilaya; do not show unrelated communes
- Delivery method: home delivery or stop desk/agency
- Shipping fee: calculated from the selected wilaya and delivery method using the existing shipping-rate source/API

Rules:

- Show loading, validation, error, success, and unavailable-rate states.
- Keep the form single-step and focused, but do not remove required anti-fraud, rate-limit, stock, or server authorization checks.
- Never trust price, inventory, shipping fee, or product identifiers received from the browser.
- Make the final CTA explicit about COD and the total amount.
- Preserve anti-fraud and shadow-order behavior; do not expose internal risk decisions to shoppers.

### 7. Add trust and support surfaces

- Add a shipping/delivery calculator that uses the same canonical wilaya and delivery-rate logic as checkout.
- Add reviews or social proof only with real data or clearly labeled placeholders; do not fabricate ratings, customer counts, or testimonials.
- Show practical reassurance near the purchase CTA: delivery coverage, exchange policy, COD, and support availability.
- Add a floating WhatsApp or Messenger action only when the configured contact destination exists. Include a tooltip/label and avoid covering checkout controls or bottom navigation.

### 8. Validate the result

Run the narrowest available checks immediately after the first edit, then broaden only as needed:

1. Typecheck or lint the touched slice.
2. Run focused tests for cart, checkout, shipping calculation, phone validation, or the relevant route.
3. Start the Next.js dev server when the change affects UI and inspect desktop and mobile behavior.
4. Check at least one narrow mobile viewport and one desktop viewport for RTL alignment, sticky/fixed overlap, text clipping, keyboard focus, and form usability.
5. Exercise the critical path: product -> variant -> COD fields -> wilaya -> commune -> delivery method -> shipping fee -> submit state.
6. Confirm no browser-only APIs leaked into Server Components and no server secrets or internal anti-fraud data reach the client.

Completion requires that the requested behavior is implemented, the critical path has a passing focused check, and any unavailable infrastructure or remaining test gap is reported clearly.

## Decision Points

- **Existing component or new component:** extend the nearest existing component when its ownership matches; create a focused component only when the behavior is reusable or the current component has a different responsibility.
- **Existing shipping source or fallback:** use the existing shipping-rate API/data. If a rate is unavailable, show an explicit unavailable state rather than silently guessing; a temporary static fallback must be marked as such and isolated.
- **Missing wishlist, reviews, or messaging configuration:** preserve the visual affordance only if it has a truthful disabled or setup state; do not add fake functionality or fabricated proof.
- **Client versus server:** keep interaction state in Client Components, but load canonical product, pricing, inventory, and delivery data on the server where the current architecture permits.
- **Desktop versus mobile conflict:** prioritize thumb-friendly mobile checkout and navigation, then enhance for larger screens without duplicating business logic.

## Deliverables

- Focused changes in the existing Next.js App Router structure
- Reusable Tailwind-styled components consistent with the repository
- Accessible Arabic/RTL labels, states, and keyboard behavior
- Real data integration for products, variants, wilayas, communes, shipping, and COD submission
- Focused validation results and a short integration note naming changed routes/components and any prerequisites
