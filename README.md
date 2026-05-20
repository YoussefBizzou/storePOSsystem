# 🧁 Délice Reda - Smart POS & Affiliate Hub
> **Fournitures Pâtisserie & Confiserie (moullazmat al-halawiya)**  

Délice Reda is a premium, high-fidelity, and **100% offline-ready Single Page Application (SPA)** designed specifically for the Marrakech-based pastry and confectionery supplies establishment. 

Built using pure client-side web technologies, the system functions as a robust **Point of Sale (POS) register** integrated with a **dynamic employee affiliate sales tracker**, an **inventory manager**, and a **data reporting suite**. It requires zero database setups, server configurations, or internet connections to operate.

---

## 🌟 Key Features

### 🛒 1. Gourmet Cashier Interface (Caisse POS)
* **Choice from PC:** Browse products via a clean, visual grid with responsive layout tags. Click any card to add it to the cart.
* **Flexible On-The-Fly Pricing:** Directly modify names and override prices on any cart line. Subtotals, Moroccan VAT, and final prices recalculate instantly.
* **Weight-Based Sales (Vente au Poids):** Support custom weight decimals in the quantity field (e.g. `0.2` for exactly `200g` of sugar priced at `20 DH/1kg`, calculating accurately to `4.00 DH` with strict floating-point protection).
* **Article Libre (Custom Item):** Add a general open-price item to checkout custom orders not listed in the catalog, with auto-focus cursor styling.
* **Moroccan Localization:** Localized with Moroccan Dirhams (**DH**), standard Moroccan VAT (**20%**), and store information.

### 🎫 2. Multi-Mode Barcode Scanning
* **Hardware USB Scanners:** Integrated event listener catches scanner inputs in keyboard emulation mode, using character speed buffer hooks to prevent keyboard conflicts.
* **Interactive Virtual Scanner Bar:** Click quick barcode pills (e.g. `|||| 500000012`) directly in the header simulator to beep and insert items for demo runs.
* **Hardware Sound Simulation:** Uses the native **HTML5 Web Audio API** to synthesize a hardware `1250 Hz` checkout sound wave on-the-fly, ensuring instant audio feedback offline without external file downloads.

### 📈 3. Live Affiliate & Coworker Tracking
* **Coworker Attribution:** Assign checkout helper tags to coworkers (**Ahmed**, **Walid**, or **Hassan**) at checkout.
* **Employee Leaderboard:** Sleek interactive rankings with gold, silver, and bronze level badges showing total revenues assisted and items sold.
* **Dynamic Bonus Estimator:** Custom sliders for fixed monthly bonus pools (distributed by rank: 50% for 1st, 30% for 2nd, 20% for 3rd) and direct commission percentages, instantly estimating monthly payouts.

### 📊 4. High-End Custom SVG Charts
* **Sales Trends (Line Chart):** Renders interactive revenue timelines over the last 15 days using raw dynamically computed SVG paths, grid lines, and interactive node tooltips.
* **Dynamic Category Donut Chart:** A dynamic, multi-segment SVG donut chart reflecting real-time sales shares across all **5 custom categories**, drawing sequentially with custom branding colors.

### 📦 5. Dynamic Inventory Manager
* **Visual Seeding:** Seeded with 18 high-quality bakery supplies across 5 custom categories:
  * **Boulangerie:** Artisanal breads, croissants, mille-feuilles.
  * **Ingrédients:** Flour, dry yeast, vanilla, almond powder, sugar.
  * **Ustensiles:** Silicone chocolate molds, professional piping bags.
  * **Emballage:** Premium cake boxes, golden round cake boards.
  * **Décoration:** Edible gold glitters, red gel colors.
* **Automated stock alerts:** Color-coded badges indicating normal stock (green), low stock (orange), or out of stock (red) based on critical safety thresholds.
* **Inline replenishment:** Quick restock action triggers (+10 / +50 units) to manage shelves instantly.

### 🧾 6. Thermal Receipts & Excel Exporter
* **Thermal Paper Print Mockups:** Modal displaying receipt layouts optimized for standard 80mm POS printers.
* **Direct Printing Query:** Customized CSS print directives (`@media print`) hide panels, borders, and controls when printing, leaving only a borderless receipt docket.
* **CSV/Excel Export:** Generates UTF-8 encoded, Excel-compatible CSV files of all sales history for quick bookkeeping import.

---

## 🛠️ Technology Stack
1. **Frontend Structure:** HTML5 (semantic, responsive layouts).
2. **Styling Engine:** Custom Vanilla CSS3 (glassmorphic cards, HSL theme palettes, subtle micro-animations, light/dark themes, and media print queries).
3. **Application Logic:** ES6+ Vanilla JavaScript.
4. **Data Layer:** Browser `localStorage` API for reliable data persistence.
5. **Chart Engine:** Pure SVG elements dynamically compiled in DOM.
6. **Sound Wave:** Synthetic Oscillator using the browser Web Audio API.

---

## 📂 Project Structure

```bash
reda-delice-pos/
├── index.html   # Main SPA template, forms, modals, print layouts
├── style.css    # Typography, glassmorphism design tokens, print stylesheets
├── app.js       # Database controllers, POS logics, charts, and scan hooks
└── README.md    # Developer and user system documentation
```

---

## ⚙️ Setup & Operational Manual

### 1. Launching the App
Simply open the `reda-delice-pos` folder and double-click `index.html`. It will launch in Google Chrome, Microsoft Edge, or any modern web browser. **No local servers, Node.js installations, or internet connections are required.**

### 2. Live Production Mode (Fresh Boot)
The app runs a persistent validation check inside `initDB()`:
* **Fresh Boot (0 DH):** The system resets sales, commissions, and dashboard charts to exactly **0 DH** on first load, keeping the seed categories, workers, and stock inventories intact.
* **Subsequent Sales:** Once the first real checkout is processed, the system sets a persistent local storage key `reda_delice_production_mode` to shield and preserve your real transaction database against subsequent page reloads.

### 3. Database Migrations
If the browser already has an older version of the product list cached in its local storage, the script runs a self-contained database migration block upon next boot to safely inject the 6 new utensils, packaging, and decoration supplies without breaking your active logs.

### 4. Setting up a Receipt Printer
1. Connect any 80mm thermal receipt printer to the checkout PC.
2. In the app, complete a checkout or click the reprint icon next to any transaction inside the **Rapports** logs.
3. Click the **Imprimer (Impression Directe)** button.
4. When the browser print window opens, select your thermal printer, toggle off "Headers and Footers" in print settings, and click **Print**. The customized print queries will output a clean, borderless docket.

---

## 💡 Developer Customizations

### Modifying Store Information
To update store address, tel, or operational hours, modify lines 603-608 in `index.html`:
```html
<div class="receipt-store-header">
    <h2>DÉLICE REDA</h2>
    <p class="store-sub">Fournitures Pâtisserie & Confiserie</p>
    <p class="store-address">Av. Eddakhla, Marrakech 40160</p>
    <p class="store-tel">Tél: +212 6 48 81 47 58</p>
    ...
</div>
```

### Adding New Categories
To add a new category to the database, append your key, name, and visual color to the `CATEGORIES` map at the top of `app.js`:
```javascript
const CATEGORIES = {
    bakery: { name: 'Boulangerie', color: 'var(--primary-color)' },
    ingredients: { name: 'Ingrédients', color: 'var(--accent-color)' },
    utensils: { name: 'Ustensiles', color: '#10B981' },
    packaging: { name: 'Emballage', color: '#3B82F6' },
    decoration: { name: 'Décoration', color: '#8B5CF6' },
    // Example:
    beverages: { name: 'Boissons', color: '#EC4899' }
};
```
Then add the matching option elements inside `index.html` filter selectors. The dynamic charting and lookup logic will adapt immediately!

---

## 📜 License
Developed for the exclusive operational use of **Délice Reda** Marrakech confectionery and baking supplies hub.
