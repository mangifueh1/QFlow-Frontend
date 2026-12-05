For QFlow, I recommend building a **REST API using Node.js + Express.js**, with PostgreSQL as your database.

Based on the current QFlow flow:

1. A business creates an account.
2. The business receives a unique QR code.
3. A customer scans the QR code.
4. The customer chooses SMS or WhatsApp notifications.
5. The customer joins the business queue.
6. The business manages the queue from its Flutter Web dashboard.
7. QFlow automatically notifies customers when their turn is approaching.

Your backend needs to handle authentication, business management, queue management, QR codes, customer registration, notifications, subscriptions and analytics.

Below is the endpoint specification I'd work from.

# **QFlow backend API specification**

**Base URL**

`https://api.qflow.cm/api/v1`

**Technology**

- Node.js + Express.js
- PostgreSQL
- JWT authentication
- SMS and WhatsApp provider integrations
- Background job processing for notifications

**Authentication**

- Business dashboard: JWT
- Public customer endpoints: QR/session-based access
- Internal operations: authenticated and authorized requests

## **1. Authentication endpoints**

These endpoints handle business registration and login.

| Method | Endpoint                    | Purpose                            |
| ------ | --------------------------- | ---------------------------------- |
| POST   | `/auth/register`            | Register a new business            |
| POST   | `/auth/login`               | Log in a business                  |
| POST   | `/auth/logout`              | Log out / invalidate session       |
| GET    | `/auth/me`                  | Get authenticated business details |
| POST   | `/auth/forgot-password`     | Request password reset             |
| POST   | `/auth/reset-password`      | Reset password                     |
| POST   | `/auth/verify-email`        | Verify business email              |
| POST   | `/auth/resend-verification` | Resend verification email          |
| PATCH  | `/auth/change-password`     | Change password                    |

**Example registration request:**

```json
{
  "businessName": "Akambi Barbing Salon",
  "email": "akambi@example.com",
  "password": "StrongPassword123"
}
```

The backend should automatically create the business account and its initial queue configuration.

## **2. Business management endpoints**

These endpoints manage business information and settings.

| Method | Endpoint                      | Purpose                  |
| ------ | ----------------------------- | ------------------------ |
| GET    | `/businesses/me`              | Get business profile     |
| PATCH  | `/businesses/me`              | Update business details  |
| GET    | `/businesses/me/settings`     | Get business settings    |
| PATCH  | `/businesses/me/settings`     | Update business settings |
| GET    | `/businesses/me/stats`        | Get business statistics  |
| GET    | `/businesses/me/subscription` | Get current subscription |
| DELETE | `/businesses/me`              | Delete business account  |

Business information can include:

- Business name
- Email
- Phone number
- Business category
- Address
- Opening and closing hours
- Business logo

## **3. QR code endpoints**

Every business should have a unique QR code.

| Method | Endpoint         | Purpose                                      |
| ------ | ---------------- | -------------------------------------------- |
| POST   | `/qr/generate`   | Generate business Quick Response code        |
| GET    | `/qr/me`         | Get business Quick Response code details     |
| POST   | `/qr/regenerate` | Generate a replacement Quick Response code   |
| PATCH  | `/qr/settings`   | Update Quick Response code configuration     |
| POST   | `/qr/deactivate` | Deactivate current Quick Response code       |
| POST   | `/qr/activate`   | Activate Quick Response code                 |

The QR code should contain a URL similar to:

```
https://qflow.cm/q/AKB3928
```

Scanning it opens the customer-facing website.

**Important:** Don't make the QR code itself contain customer information. It should only identify the business and direct the customer to QFlow.

## **4. Public customer endpoints**

These endpoints are used by your HTML, CSS and JavaScript customer-facing application.

They should not require business login.

| Method | Endpoint                           | Purpose                                                   |
| ------ | ---------------------------------- | --------------------------------------------------------- |
| GET    | `/public/qr/:code`                 | Retrieve public business information                      |
| POST   | `/public/qr/:code/scan`            | Register a Quick Response code scan and create a scan session |
| GET    | `/public/queue/:businessId`        | Get public queue information                              |
| POST   | `/public/queue/:businessId/join`   | Join a business queue                                     |
| GET    | `/public/tickets/:ticketId`        | Get customer ticket information                           |
| GET    | `/public/tickets/:ticketId/status` | Check queue position and status                           |
| POST   | `/public/tickets/:ticketId/cancel` | Cancel a queue ticket                                     |
| POST   | `/public/tickets/:ticketId/verify` | Verify customer phone number                              |

**Example: joining a queue**

```json
{
  "name": "John",
  "phone": "+237673000000",
  "notificationChannel": "whatsapp",
  "scanSessionToken": "temporary-session-token"
}
```

The backend should:

1. Validate the QR code and scan session.
2. Check whether the business is accepting customers.
3. Validate the customer's phone number.
4. Check for duplicate active queue entries.
5. Create a queue ticket.
6. Assign a queue number.
7. Return the ticket details.

Example response:

```json
{
  "success": true,
  "ticket": {
    "id": "ticket_123",
    "queueNumber": 12,
    "status": "waiting",
    "position": 4
  }
}
```

The customer should immediately see their queue number and estimated waiting time.

## **5. Queue management endpoints**

**Core MVP functionality**

This is arguably the most important section of QFlow.

These endpoints will be used by the business dashboard.

| Method | Endpoint                      | Purpose                         |
| ------ | ----------------------------- | ------------------------------- |
| GET    | `/queue`                      | Get current business queue      |
| GET    | `/queue/active`               | Get currently active customers  |
| GET    | `/queue/history`              | Get previous queue entries      |
| POST   | `/queue/next`                 | Call the next customer          |
| POST   | `/queue/entries`              | Manually add a walk-in customer |
| GET    | `/queue/entries/:id`          | Get specific queue entry        |
| PATCH  | `/queue/entries/:id/status`   | Update customer status          |
| POST   | `/queue/entries/:id/recall`   | Recall a customer               |
| POST   | `/queue/entries/:id/skip`     | Skip a customer                 |
| POST   | `/queue/entries/:id/complete` | Mark customer as served         |
| POST   | `/queue/entries/:id/cancel`   | Remove a customer from queue    |
| POST   | `/queue/pause`                | Pause queue                     |
| POST   | `/queue/resume`               | Resume queue                    |
| POST   | `/queue/clear`                | Clear queue at end of day       |

### **Queue status definitions**

I recommend using these statuses:

| Status      | Meaning                            |
| ----------- | ---------------------------------- |
| `waiting`   | Customer is waiting                |
| `notified`  | Customer has been notified         |
| `called`    | Customer has been called           |
| `serving`   | Customer is currently being served |
| `completed` | Customer has been served           |
| `skipped`   | Customer was skipped               |
| `cancelled` | Customer cancelled                 |
| `no_show`   | Customer failed to show up         |

Do not allow arbitrary status changes. Define valid transitions so that the queue cannot end up in inconsistent states.

### **How `/queue/next` should work**

When the business clicks **Next Customer**:

1. Find the next eligible customer.
2. Update their status.
3. Recalculate remaining queue positions.
4. Trigger the appropriate notification.
5. Return the customer information to the dashboard.

This operation should be atomic in PostgreSQL to prevent two simultaneous requests from calling the same customer.

## **6. Notification endpoints**

QFlow's notification functionality is one of its main selling points.

| Method | Endpoint                     | Purpose                      |
| ------ | ---------------------------- | ---------------------------- |
| GET    | `/notifications/preferences` | Get notification settings    |
| PATCH  | `/notifications/preferences` | Update notification settings |
| GET    | `/notifications/history`     | Get notification history     |
| POST   | `/notifications/test`        | Send test notification       |
| POST   | `/notifications/:id/retry`   | Retry failed notification    |
| GET    | `/notifications/:id`         | Get notification details     |

However, there is something important here:

**You do not need a public endpoint for every notification.**

Your backend should automatically trigger notifications when queue events occur.

For example:

- Customer joins queue → confirmation notification.
- Customer is approaching their turn → notification.
- Customer is next → notification.
- Customer is skipped → appropriate status notification.

The backend should use a background job system to send SMS and WhatsApp messages.

This prevents notification provider delays from slowing down queue operations.

## **7. Queue configuration endpoints**

Businesses should be able to customize how their queues operate.

| Method | Endpoint              | Purpose                    |
| ------ | --------------------- | -------------------------- |
| GET    | `/queue/settings`     | Get queue configuration    |
| PATCH  | `/queue/settings`     | Update queue configuration |
| GET    | `/queue/services`     | Get available services     |
| POST   | `/queue/services`     | Create a service           |
| PATCH  | `/queue/services/:id` | Update a service           |
| DELETE | `/queue/services/:id` | Delete a service           |

Possible configuration options:

- Maximum queue capacity.
- Estimated service duration.
- Notification threshold (e.g. notify when 3 people remain).
- Allow or disallow walk-ins.
- Allow or disallow customer cancellation.
- Operating hours.
- Queue availability.

For example, a barber can configure QFlow to notify customers when they are three positions away from being served.

## **8. Analytics endpoints**

These endpoints provide information for the business dashboard.

| Method | Endpoint                   | Purpose                          |
| ------ | -------------------------- | -------------------------------- |
| GET    | `/analytics/overview`      | General business overview        |
| GET    | `/analytics/queue`         | Queue performance                |
| GET    | `/analytics/customers`     | Customer statistics              |
| GET    | `/analytics/notifications` | Notification statistics          |
| GET    | `/analytics/revenue`       | Subscription/revenue information |
| GET    | `/analytics/export`        | Export business statistics       |

Useful metrics:

- Total customers served.
- Total customers registered.
- Average waiting time.
- Average service duration.
- Customers who cancelled.
- Customers who failed to show up.
- SMS delivery success rate.
- WhatsApp delivery success rate.

You don't need all these analytics in the first release.

## **9. Subscription and payment endpoints**

Since QFlow has Starter and Professional plans, you need a way to manage subscriptions.

| Method | Endpoint                  | Purpose                         |
| ------ | ------------------------- | ------------------------------- |
| GET    | `/plans`                  | Get available plans             |
| GET    | `/subscriptions/me`       | Get current subscription        |
| POST   | `/subscriptions/checkout` | Initiate subscription payment   |
| POST   | `/subscriptions/cancel`   | Cancel subscription             |
| POST   | `/payments/initialize`    | Initialize payment              |
| GET    | `/payments/:id`           | Check payment status            |
| POST   | `/webhooks/payments`      | Receive payment provider events |

Payment webhooks must be verified before updating subscription status.

Do not trust a payment success response coming directly from the Flutter application.

## **10. Administrative endpoints**

These are for you as the QFlow platform administrator, not ordinary businesses.

| Method | Endpoint                       | Purpose                       |
| ------ | ------------------------------ | ----------------------------- |
| GET    | `/admin/businesses`            | List registered businesses    |
| GET    | `/admin/businesses/:id`        | View business details         |
| PATCH  | `/admin/businesses/:id/status` | Suspend or activate business  |
| GET    | `/admin/subscriptions`         | View subscriptions            |
| GET    | `/admin/payments`              | View payments                 |
| GET    | `/admin/notifications`         | Monitor notifications         |
| GET    | `/admin/dashboard`             | Platform statistics           |
| GET    | `/admin/audit-logs`            | View important system actions |

All admin endpoints must require a separate administrative authorization check.

## **11. System endpoints**

These are useful for monitoring the backend.

| Method | Endpoint                | Purpose                                                 |
| ------ | ----------------------- | ------------------------------------------------------- |
| GET    | `/health`               | Check whether the application programming interface is running |
| GET    | `/health/database`      | Check database connection                               |
| GET    | `/health/notifications` | Check notification service                              |
| GET    | `/version`              | Get application programming interface version           |

# **What I recommend building first**

Although I've listed all the endpoints QFlow could eventually need, I would not build all of them immediately.

You are building an MVP that needs to work reliably for your first paying businesses. I would divide development into four phases.

## **Phase 1 — Foundation**

*Build first*

Authentication, businesses and QR codes

- `/auth/register`
- `/auth/login`
- `/auth/me`
- `/auth/forgot-password`
- `/auth/reset-password`
- `/businesses/me`
- `/businesses/me/settings`
- `/qr/generate`
- `/qr/me`
- `/public/qr/:code`
- `/public/qr/:code/scan`

## **Phase 2 — Queue engine**

*Build second*

The core QFlow functionality

- `/public/queue/:businessId`
- `/public/queue/:businessId/join`
- `/public/tickets/:ticketId`
- `/public/tickets/:ticketId/status`
- `/public/tickets/:ticketId/cancel`
- `/queue`
- `/queue/next`
- `/queue/entries`
- `/queue/entries/:id/status`
- `/queue/entries/:id/recall`
- `/queue/pause`
- `/queue/resume`

## **Phase 3 — Notifications**

*Build third*

SMS and WhatsApp automation

- `/notifications/preferences`
- `/notifications/history`
- `/notifications/test`
- `/notifications/:id/retry`
- `/notifications/:id`

## **Phase 4 — Business operations**

*After MVP*

Monetization, analytics and administration

- Queue settings and services
- Analytics endpoints
- Subscription endpoints
- Payment endpoints
- Admin endpoints

# **Important architectural decisions**

There are five things I would get right before writing the backend.

**1. Separate public and private routes.**

Your Flutter Web dashboard uses authenticated business endpoints. Your HTML/JS customer application uses public endpoints with limited permissions.

Never expose business authentication tokens to the customer application.

**2. Use a background job system.**

Use something like BullMQ with Redis for notification processing. Queue operations should not wait for SMS or WhatsApp providers to respond.

**3. Use database transactions.**

Queue numbering, calling the next customer, cancellation and position recalculation need concurrency protection. Otherwise, two customers could receive the same queue number or two requests could call the same person.

**4. Implement real-time updates.**

I recommend Socket.IO for the business dashboard. Customers can initially use HTTP polling to refresh their ticket status, with push notifications for important events.

**5. Don't assume a QR scan proves physical presence.**

A permanent QR link can be photographed and shared. A scan session alone does not prevent remote queue registration. If you want stronger protection, use rotating QR codes or an additional on-site verification mechanism.

# **My recommended backend structure**

I'd organize your Express.js project like this:

```
qflow-backend/
│
├── src/
│   ├── config/
│   ├── database/
│   ├── middleware/
│   │   ├── authenticate.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   └── rateLimiter.js
│   │
│   ├── modules/
│   │   ├── auth/
│   │   ├── businesses/
│   │   ├── qr/
│   │   ├── customers/
│   │   ├── queue/
│   │   ├── notifications/
│   │   ├── analytics/
│   │   ├── subscriptions/
│   │   ├── payments/
│   │   └── admin/
│   │
│   ├── jobs/
│   ├── sockets/
│   ├── utils/
│   ├── app.js
│   └── server.js
│
├── migrations/
├── tests/
├── .env
├── .env.example
└── package.json
```

Each module should have its own routes, controllers, services and repositories.

## **Final recommendation**

*My recommendation*

Don't start by implementing 80+ endpoints. Start with the authentication, QR registration, customer joining and queue management flow.

Those features must work perfectly before QFlow can deliver its core value.

I would also make one important distinction: **QFlow is a queue-management system, not just a notification system.** Your queue engine should be the foundation, and SMS/WhatsApp should be services built around it.

The next logical step is to design the PostgreSQL database schema around these endpoints before implementing them. That will prevent you from having to redesign your database halfway through development.
