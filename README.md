# Campus Quick Delivery

A peer-to-peer delivery web application built for college students to request and deliver everyday items across campus spots and hostels.

---

## Live Demo

- **Deployed App (Vercel):** `https://your-vercel-project-link.vercel.app` *(replace with your live Vercel URL)*

---

## 1. The Problem

Inside a large college campus, walking from hostels (Residency 1–4) or academic buildings to spots such as Chai Adda, Tuck Shop, or the Library just to pick up a coffee, snack, or lab printout easily takes 15–20 minutes. Outside food delivery apps do not enter campus gates, and students often end up making long walks for small items—even when another student is already walking back along that exact same route.

---

## 2. The Solution

**Campus Quick Delivery** connects students who need an item with fellow students who are already near that pickup point. Instead of complicated delivery fees, live GPS maps, or online payment gateways, the platform keeps the workflow direct and practical:

- A student posts what they need along with the pickup point, drop location, and their phone number.
- Another student heading that way sees the live request card, calls them directly to confirm, and accepts the delivery.

---

## 3. How It Works (Step-by-Step)

1. **Signup & Login:** Students create an account using their full name, phone number, email, and password.
2. **Post a Request:** On the **Post Request** page, the user enters the item name, selects pickup and drop locations from 11 campus spots, confirms their contact number, and adds an optional note. Once submitted, the request card goes live on the board.
3. **Browse, Call & Accept:** On the **Take Request** page, other students can search by item name or filter requests by campus location. They can call the requester directly using the call button and accept the delivery by entering their own name and phone number.
4. **Track & Complete Delivery:** Both the requester and the runner can view active orders on the **Accepted** page. Once the item is handed over, the runner marks the request as **Delivered**.
5. **Profile & Activity History:** The **Profile** page displays the student's details, logout option, total requests posted, total requests taken, completed deliveries, and a complete history of both.

---

## 4. Tech Stack & Design Decisions

### What Was Used
- **Frontend:** HTML5, CSS3 (custom responsive stylesheets with a mobile-first stacked layout), and Vanilla JavaScript (`fetch` API for server communication and `localStorage` for active user session handling).
- **Backend:** Node.js and Express.js serving static frontend files along with REST APIs (`/api/signup`, `/api/login`, `/api/requests`, `/api/requests/accept`, `/api/requests/deliver`).
- **Data Storage:** File-based JSON storage (`backend/db.json`) handled through Node's built-in `fs` module.

### What Was Intentionally Excluded
- **No CSS Frameworks:** Built with custom CSS from scratch without Bootstrap or Tailwind to keep the code lightweight and easy to inspect.
- **No Payment Gateway or Fee Math:** Left out online payments, delivery charges, and live map tracking so students can coordinate directly over a quick phone call.
- **No Heavy UI Libraries:** Kept the frontend in plain HTML, CSS, and JavaScript for fast page loads across mobile and desktop browsers.

---

## 5. Folder Structure

```text
campus-quick-delivery/
├── assets/
│   ├── icons/
│   └── images/
├── backend/
│   ├── db.json                # Stores registered users and delivery requests
│   ├── package.json           # Backend dependencies (Express)
│   └── server.js              # Express server and REST API endpoints
├── css/
│   ├── style.css              # Base layout, navbar, buttons, and footer styles
│   ├── dashboard.css          # Forms, cards, modals, and page components
│   └── responsive.css         # Mobile and tablet breakpoints
├── js/
│   ├── data.js                # Campus locations list and API fetch helpers
│   ├── auth.js                # Login, signup, and session protection
│   ├── app.js                 # Home page live feed and campus spot chips
│   ├── requests.js            # Create request form, filtering, and accept modal
│   ├── accept-request.js      # Active deliveries and mark-as-delivered logic
│   └── profile.js             # User stats and request history
├── pages/
│   ├── home.html
│   ├── create-request.html
│   ├── requests.html
│   ├── accepted-requests.html
│   └── profile.html
├── .gitignore
├── index.html                 # Login and signup entry page
└── README.md
```

---

## 6. Future Scope & Conclusion

### Possible Future Additions
- Restricting registration to official college email domains (`@college.edu`) for verified campus access.
- Adding an option for requesters to cancel or edit an open request before it gets accepted.
- Adding basic browser notifications when a posted request is accepted by a runner.

### Conclusion
Campus Quick Delivery solves a simple, everyday campus coordination problem with a clean interface and a lightweight full-stack setup. By combining vanilla frontend code with a straightforward Express backend, the application stays fast and practical for real student-to-student use across campus.
