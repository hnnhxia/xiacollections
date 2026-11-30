# Fuzz & Bloom — Xia's Collections

**Selected theme:** E-Commerce Website (handmade wire flowers, Cebu City, Philippines)

## Description
A responsive, multi-page online shop built with plain **HTML, CSS and JavaScript**. Customers can browse
and search handmade wire flowers, view product details, calculate totals, add items to a cart, place a
(simulated) order, read and post reviews, browse a photo gallery and contact the shop. Login, Sign Up and
Forgot Password pages are included. The shop owner has a hidden admin panel (⚙ in the footer) for
managing reviews, gallery photos, orders and logs.

## Pages
| Page | File |
|---|---|
| Home | `index.html` |
| About (story, mission, vision, craft) | `about.html` |
| Products / Services (search, filter, sort, calculator) | `products.html` |
| Details / Information (`?id=` product) | `details.html` |
| Contact / Registration form | `contact.html` |
| Gallery (lightbox) | `gallery.html` |
| Reviews | `reviews.html` |
| Login | `login.html` |
| Sign Up | `signup.html` |
| Forgot Password | `forgot-password.html` |

## JavaScript functionalities
1. Welcome message on load + live date/time greeting (Manila time)
2. Login validation, Sign Up validation (full name, username, email, password match) and Forgot Password email validation
3. Show / hide password and password-strength meter
4. Search, category filter and sorting of products
5. Price / total cost calculation (stem calculator, product quantity total)
6. Shopping cart (add, change quantity, remove, checkout with `confirm()`)
7. Image gallery with lightbox (keyboard + swipe)
8. Review form with star rating, character counter and bad-word censoring
9. Chatbot with quick questions

## Folder structure
```
index.html, about.html, products.html, details.html, contact.html,
gallery.html, reviews.html, login.html, signup.html, forgot-password.html
css/styles.css
js/data.js      product + price data
js/main.js      shared: nav, auth session, cart, admin, chatbot, Supabase helpers
js/shop.js      home featured, products page, calculator, details page
js/gallery.js   gallery + lightbox
js/reviews.js   reviews list + form
js/auth.js      login / sign up / forgot password
js/contact.js   contact form
images/         ← put all pictures here (see images/README.txt)
```

## How to run
1. Copy all your pictures into the `images/` folder.
2. Open `index.html` in a browser (or use the VS Code **Live Server** extension).
3. An internet connection is needed for the account, cart, order and review features (Supabase).

## How to deploy (free)
* **Netlify:** go to app.netlify.com/drop and drag the whole project folder onto the page.
* **Vercel:** import the folder/repository; no build command is needed (static site).

## Notes
* Account, cart, orders and reviews use the project's Supabase database (URL and key in `js/main.js`).
* Credentials in client-side JavaScript are visible to everyone — use only the public (publishable) key.
