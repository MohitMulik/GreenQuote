# GreenQuote Mobile (Expo / React Native)

Native iOS & Android mobile application for GreenQuote, sharing the `@greenquote/shared` financial engine and Zod schemas with the web platform.

## Features
- **Installer Portal:** Live quote pipeline, 3-tier Good / Better / Best quote builder with PM Surya Ghar subsidy & monthly EMI calculation, and milestone completion evidence upload.
- **Homeowner Portal:** Token lookup, SMS OTP verification, PII unmasking, tier & down-payment comparison, soft-pull lender prequalification, KFS disclosure, and digital e-sign.
- **Operations & Lender Console:** Live fraud flag clearance, installer KYB approvals, and cooling-off-enforced milestone payout releases.

## Running Locally

1. Start the GreenQuote web/API server (`npm run dev` from the repository root).
2. From `greenquote/`, install and launch Expo:
   ```bash
   npm install
   npm run start -w @greenquote/mobile
   ```
3. Configure `EXPO_PUBLIC_API_URL` (or tap **API Server** on the sign-in screen) to point to your backend (`http://10.0.2.2:3000` for Android Emulator, `http://localhost:3000` for iOS Simulator, or your LAN IP / Render URL for physical devices).
