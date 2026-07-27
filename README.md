# Ecommerce FrontEnd — Next.js Storefront

**A Persian (RTL) Next.js storefront for the ASP.NET Core Shopping API.**

> Portfolio / resume project — App Router storefront with JWT auth, shopping cart, checkout, and an admin panel for catalogue management.

## About

This is the client for the [Shopping ASP.NET Core E-Commerce API](https://github.com/amirhassan-sm/aspnetcore-ecommerce-api). It provides a full shop experience: browse categories and products, manage a client-side cart with server-side stock checks, place orders, and (for admins) manage products, categories, features, media, users, and roles.

The UI is built with the Next.js App Router, TypeScript, and Tailwind CSS. Data fetching uses TanStack Query; cart state uses Redux Toolkit. Axios talks to the backend with automatic JWT refresh. Forms are validated with React Hook Form and Zod.

## Related repository

| Layer | Repository |
|-------|------------|
| **Backend API** | [aspnetcore-ecommerce-api](https://github.com/amirhassan-sm/aspnetcore-ecommerce-api) |
| **This frontend** | [Ecommerce-FrontEnd](https://github.com/amirhassan-sm/Ecommerce-FrontEnd) |

## Features

- **Storefront** — home, product list/search, product details (gallery, videos, features)
- **Cart & checkout** — quantity checks via API, server-enriched basket prices, order placement
- **Auth** — register / login, JWT access + refresh, protected routes by role
- **User area** — profile, my orders, order details
- **Admin panel** (`/admin`) — CRUD for products, categories, features, media, users, roles, and orders
- **RTL / Persian UI** — storefront oriented for Persian users

## Tech Stack

| Concern | Technology |
|---------|------------|
| Framework | Next.js 16 (App Router) + React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 + shadcn/ui |
| Data fetching | TanStack Query |
| Client state | Redux Toolkit (cart) |
| HTTP | Axios (service layer + JWT refresh) |
| Forms | React Hook Form + Zod |
| Auth helpers | jose, js-cookie |

## Roles

| Role | Access |
|------|--------|
| **Guest** | Home, products, details, cart |
| **User** | Checkout, profile, my orders |
| **Admin** | Full `/admin` panel — catalogue, media, roles, users |

## Prerequisites

- Node.js 20+ (recommended)
- npm (or compatible package manager)
- Running [backend API](https://github.com/amirhassan-sm/aspnetcore-ecommerce-api) (default `http://localhost:5250`)

## Getting Started

### 1. Clone & install

```bash
git clone https://github.com/amirhassan-sm/Ecommerce-FrontEnd.git
cd Ecommerce-FrontEnd
cp .env.example .env.local
npm install
```

### 2. Configure environment

Edit `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5250
NEXT_PUBLIC_APP_NAME=فروشگاه من
```

Point `NEXT_PUBLIC_API_BASE_URL` at your API host if it differs from the default.

### 3. Run the app

```bash
npm run dev
```

| Item | URL |
|------|-----|
| Storefront | http://localhost:3000 |
| Admin panel | http://localhost:3000/admin |
| Backend API (default) | http://localhost:5250 |
| Swagger (backend) | http://localhost:5250/swagger |

### Other scripts

```bash
npm run build    # production build
npm run start    # run production server
npm run lint     # ESLint
npm run format   # Prettier
```

## Project structure

```text
src/
  app/
    (store)/     # Storefront — home, products, cart, checkout, orders, profile
    (auth)/      # Login / register
    (admin)/     # Admin panel
  components/    # UI, layout, admin widgets
  features/      # Feature compositions (catalog, cart, auth, orders)
  services/      # API layer (Axios stays out of components)
  store/         # Redux Toolkit (cart)
  providers/     # Query / Auth / Redux providers
  hooks/         # Shared hooks
  lib/           # API client, auth storage, helpers
  types/         # API contracts
  middleware/    # Route protection helpers
```

## Cart & checkout flow

```text
1. GET  /api/Order/check-quantity   → validate stock before add/update
2. POST /api/Order/basket           → enrich cart with server prices
3. POST /api/Order/register         → place order (authenticated User)
4. GET  /api/Order/my-orders        → list user orders
```

Prices always come from the server; the client never trusts its own price values.

## Backend pairing

Start the API first (see the [backend README](https://github.com/amirhassan-sm/aspnetcore-ecommerce-api)), then run this frontend with a matching `NEXT_PUBLIC_API_BASE_URL`.

On first use:

1. Register a user via the storefront (role `User` is assigned by the API).
2. Promote one account to `admin` via the API (`api/UserRoles`) or the database.
3. Sign in and open `/admin` to manage the catalogue.

## License

This project is provided as-is for learning and portfolio use. Add a license file (e.g. MIT) if you plan to open-source it formally.
