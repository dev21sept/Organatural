# OrgaNatural Backend API

Base URL: `https://<your-api-domain>/api` (local: `http://localhost:5000/api`)

The website (`organatural-react`) and its admin panel (`/admin`) both use this API.
Set `VITE_API_URL` in the website and `CLIENT_URL` here so they can talk to each other.

## Authentication

Send the token from a login response as a header:

```
Authorization: Bearer <token>
```

| Label | Meaning |
|---|---|
| Public | No token needed |
| Optional | Works without a token; if a customer token is sent, the order is linked to that account |
| Customer | Customer token required |
| Admin | Admin token required |
| Any | Admin or customer token |

Uploads (`multipart/form-data`) are marked **form**. Everything else is JSON.
Uploaded images are served from `/uploads/...` on the same server.

---

## Health
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/health` | Public | `{ status: "ok" }` – use for uptime checks |

## Auth – `/auth`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| POST | `/auth/login` | Public | Website login page. `{ email, password }` → `{ type: "admin", token, admin }` or `{ type: "customer", token, customer }`. Admin is checked first. |
| POST | `/auth/admin/login` | Public | `{ email, password }` → `{ token, admin }` |
| POST | `/auth/customer/register` | Public | `{ firstName, lastName, email, phone, password }` → `{ token, customer }` |
| POST | `/auth/customer/login` | Public | `{ email, password }` → `{ token, customer }` |
| GET | `/auth/me` | Any | Current admin or customer profile |
| PUT | `/auth/password` | Any | `{ currentPassword, newPassword }` (min 8 chars) |

The first admin account comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` via `npm run seed`.

## Products – `/products`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| GET | `/products` | Public | Query: `search`, `category` (id), `status`, `page`, `limit` → `{ products, total, page, totalPages }` |
| GET | `/products/slug/:slug` | Public | One product with images, category, variants |
| GET | `/products/:id` | Public | One product by id |
| POST | `/products` | Admin, **form** | `title, description, categoryId, price, discountPrice, sku, stock, weight, length, width, height, status, variants` + up to 8 `images` |
| PUT | `/products/:id` | Admin, **form** | Same fields as create; new `images` are added to existing ones |
| DELETE | `/products/:id` | Admin | |
| DELETE | `/products/images/:imageId` | Admin | Remove one image |

`variants` is a JSON string: `[{ "name": "400g", "price": 600, "discountPrice": 549, "weight": 400 }]`.
`price` = MRP, `discountPrice` = selling price.

## Categories – `/categories`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| GET | `/categories` | Public | |
| POST | `/categories` | Admin, **form** | `name, description` + optional `image` |
| PUT | `/categories/:id` | Admin, **form** | |
| DELETE | `/categories/:id` | Admin | |

## Orders – `/orders`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| POST | `/orders` | Optional | `{ customerName, customerEmail, customerPhone, shippingAddress, shippingFee, paymentMethod: "cod"\|"online", couponCode?, items: [{ productId, variant?, quantity, image? }] }`. Prices are worked out on the server. Online payments get 10% off (prepaid offer). Sends confirmation email + PDF invoice. |
| GET | `/orders/my` | Customer | My orders |
| GET | `/orders/my/:id` | Customer | One of my orders |
| POST | `/orders/my/:id/cancel` | Customer | Allowed within 2 hours, only while `pending`/`confirmed`. Restores stock, emails the customer. |
| GET | `/orders/:id/invoice` | Any | PDF invoice (customers only for their own orders) |
| GET | `/orders` | Admin | Query: `status`, `search`, `page`, `limit` |
| GET | `/orders/:id` | Admin | |
| PATCH | `/orders/:id/status` | Admin | `{ status?, trackingNumber?, paymentStatus? }`. Emails the customer on shipped/delivered. |

Order status values: `pending, confirmed, processing, shipped, delivered, cancelled`.

## Payments (Razorpay) – `/payments`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| GET | `/payments/key` | Public | Razorpay public key id |
| POST | `/payments/razorpay/order` | Public | `{ orderId }` → `{ razorpayOrderId, amount, currency, keyId }` |
| POST | `/payments/razorpay/verify` | Public | `{ orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }`. Marks the order paid after the signature is checked. |

## Coupons – `/coupons`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| POST | `/coupons/validate` | Public | `{ code, subtotal }` → `{ code, discount, ... }` |
| GET | `/coupons` | Admin | |
| POST | `/coupons` | Admin | Coupon fields |
| PUT | `/coupons/:id` | Admin | |
| DELETE | `/coupons/:id` | Admin | |

## Customers – `/customers`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| GET | `/customers/me` | Customer | Profile with addresses |
| PUT | `/customers/me` | Customer | Update profile |
| POST | `/customers/me/addresses` | Customer | Add address |
| PUT | `/customers/me/addresses/:addressId` | Customer | |
| DELETE | `/customers/me/addresses/:addressId` | Customer | |
| GET | `/customers` | Admin | Query: `search`, `page`, `limit` |
| GET | `/customers/:id` | Admin | With orders and addresses |
| PATCH | `/customers/:id/status` | Admin | Block / unblock |

## Reviews – `/reviews`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| GET | `/reviews/product/:productId` | Public | `{ reviews, average, count }` |
| POST | `/reviews` | Customer | `{ productId, rating, comment }` |
| GET | `/reviews` | Admin | All reviews |
| DELETE | `/reviews/:id` | Admin | |

## Wishlist – `/wishlist`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| GET | `/wishlist/my` | Customer | |
| POST | `/wishlist` | Customer | `{ productId }` |
| DELETE | `/wishlist/:productId` | Customer | |

## Blog – `/blog`
| Method | Path | Access | Body / Notes |
|---|---|---|---|
| GET | `/blog` | Public | |
| GET | `/blog/:slug` | Public | |
| POST | `/blog` | Admin, **form** | Post fields + optional `image` |
| PUT | `/blog/:id` | Admin, **form** | |
| DELETE | `/blog/:id` | Admin | |

## Dashboard – `/dashboard`
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/dashboard/summary` | Admin | Sales, orders and customer stats for the admin dashboard |

---

## Going live (backend on its own server)

1. Copy `.env.example` to `.env` and fill in real values:
   - `DB_*`: your MySQL server
   - `JWT_SECRET`: a long random string
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`: the admin login
   - `CLIENT_URL`: your website address(es), e.g. `https://organatural.in,https://www.organatural.in`
   - `RAZORPAY_*`, `SMTP_*`
2. `npm install --production`
3. `npm run seed`: creates the admin (once)
4. `npm run import:products`: loads the OrgaNatural catalogue (once)
5. `npm start`: use a process manager such as PM2 (`pm2 start src/server.js --name organatural-api`) and put Nginx/HTTPS in front.
6. Keep the `uploads/` folder on persistent disk and back it up; product images live there.

Then build the website with `VITE_API_URL=https://<your-api-domain>` and host its `dist/` folder.
The host must send unknown paths (e.g. `/admin/orders`, `/products/date-bite-no-added-sugar`) to `index.html`.
