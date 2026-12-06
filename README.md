# General Store — Multi-File Static Website

Professional general store (mixed products) — khud code kiya hua, koi server ya build step nahi chahiye. Is zip ko extract kar ke kisi bhi static hosting par chala sakte hain.

## Files

| File | Kaam |
|---|---|
| `index.html` | Storefront — hero, categories, featured/deals, product detail, cart, COD checkout |
| `admin.html` | Admin portal — setup/login, dashboard, products, orders, settings |
| `assets/css/style.css` | Storefront ki saari styling |
| `assets/css/admin.css` | Admin portal ki styling |
| `assets/js/data.js` | Shared data — sample products, storage helpers, settings, password hashing |
| `assets/js/store.js` | Storefront logic — search, filter, sort, cart, checkout |
| `assets/js/admin.js` | Admin logic — auth, product CRUD, photo upload, orders, settings |

CSS `.css` files mein hai, JS `.js` files mein — sab kuch ek file mein nahi hai, is liye file chhoti aur manage karna asaan hai.

## Kaise kholein

1. Zip extract karein.
2. `index.html` par double-click karein — browser mein store khul jayega. Internet ki zaroorat sirf sample product photos ke liye hai; baaki sab offline chalta hai.
3. Ya poora folder kisi bhi static hosting (GitHub Pages, Netlify, apni hosting) par upload kar dein.

## Admin portal

1. `admin.html` kholein ya storefront ke top se **Admin** par click karein.
2. **Pehli dafa:** setup screen par apna admin email aur password banayein (kam az kam 6 characters). **Koi default password nahi hai** — password sirf hash ki soorat mein browser mein save hota hai, kisi file mein nahi likha.
3. Us ke baad login screen se sign in karein.

## Product kaise add karein

1. Admin → **Products** → **Add New Product**.
2. Naam, category, price, old price (discount ke liye), stock aur description likhein.
3. **Photo upload:** "Choose Photo" se apne phone/computer se photo select karein — JPG, PNG, WebP ya GIF, max **6 MB**. Photo foran preview mein dikhegi. **Change** ya **Remove** bhi kar sakte hain. URL likhne ki zaroorat nahi — photo browser ki storage mein save hoti hai.
4. **Publish** tick karein to product foran storefront par live ho jata hai. Untick karne se product chhup jata hai.
5. **Edit / Delete** products table se hota hai. **Publish / Unpublish** button se product ko live ya hidden karein.

## Orders

Customer Cash on Delivery (COD) checkout karta hai to order banta hai — order number `GS-1001` se shuru hota hai, stock khud kam ho jata hai, aur order Admin → **Orders** mein dikhta hai. Wahan status badal sakte hain: Pending → Confirmed → Delivered / Cancelled.

## Settings

Admin → **Settings** se store ka naam, phone, address, delivery charge (default Rs 250) aur free-delivery limit (default Rs 3,000) badal sakte hain — storefront par foran dikhne lagte hain. Wahan se admin password bhi change hota hai.

## Backup / hosting notes

- **Data browser ke localStorage mein save hota hai** — is liye products aur orders usi browser mein dikhte hain jis mein add kiye gaye thay. Agar doosre computer/browser par dekhna hai to wahan dobara add karne honge.
- Sample products (14) sirf tab dikhte hain jab koi product save nahi hua — admin apne asal products add kar ke un ko replace kar sakta hai (products table se delete kar dein).
- Photo upload data URL ki soorat mein save hoti hai, is liye bohat bari photos (6 MB ke qareeb) storage bhar sakti hain — chhoti, compressed photos behtar hain.
- **Koi real payment gateway nahi hai** — sirf Cash on Delivery hai.
- Agar admin password bhool jayein to browser ka site data (localStorage) clear kar ke dobara setup karna hoga — is liye password yaad rakhein.
