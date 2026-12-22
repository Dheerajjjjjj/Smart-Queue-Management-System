# 🌐 Smart Queue Management System (Minor Project Website)

All website files are organized in **this single folder** so you can easily open, explore, edit, and run it in **Visual Studio Code (VS Code)**.

---

## 📂 All Files in One Folder

| File | What It Does |
|---|---|
| **`index.html`** | 🏠 Website Landing Page with flow chart overview & live counters glance |
| **`dashboard.html`** | 👤 Customer Dashboard: Book Token, Live Wait Time, Live Queue, History |
| **`admin.html`** | 🛡️ Admin & Staff Console: Call Next Token, Recall Chime, Complete, No-Show |
| **`display.html`** | 📺 Lobby TV Display: Fullscreen board with audio chime bell & voice announcements |
| **`reports.html`** | 📊 Analytics & Reports: Interactive Chart.js charts & one-click CSV Export |
| **`login.html`** | 🔑 Login page with Customer & Staff tabs + one-click demo credentials |
| **`register.html`** | 📝 Customer registration form |
| **`style.css`** | 🎨 Clean styling, animations, and printable physical ticket slip layout |
| **`app.js`** | ⚙️ All website logic, wait time calculations, Web Audio chime, & data engine |
| **`database.sql`** | 🗄️ Complete MySQL database schema & sample data (for phpMyAdmin) |
| **`server.js`** | 🚀 Optional lightweight Node.js + MySQL backend server |
| **`package.json`** | 📦 Dependencies configuration |
| **`.env`** | 🔧 Database connection settings (localhost:3306, root, smart_queue_db) |

---

## 💻 How to Open and Run in VS Code

### Step 1: Open in VS Code
1. Open Visual Studio Code.
2. Click **File** &rarr; **Open Folder...**
3. Select this folder:
   `C:\Users\DHEERAJ\.gemini\antigravity\scratch\smart-queue-website`

You will immediately see all files neatly listed in your VS Code sidebar!

---

### Option A: Instant Run with VS Code Live Server (Zero Configuration!)
You don't need any complex setup to demonstrate or test the website:
1. In VS Code, install the extension **"Live Server"** (by Ritwick Dey) if you haven't already.
2. Right-click on **`index.html`** and click **"Open with Live Server"**.
   *(Or simply double-click `index.html` in your Windows file manager!)*
3. The website opens in your browser immediately. All features work out of the box:
   - Book tokens with sequential numbers (`A-101`, `A-102`).
   - Dynamic estimated wait time and queue position calculation.
   - Admin calling next token with dual-tone audio chime bell and voice callout!
   - View history and submit 5-star ratings.

---

### Option B: Run with MySQL Database (Full Stack)
If your examiner asks to see MySQL database connectivity:
1. Start **Apache** and **MySQL** in **XAMPP** or **WAMP**.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`).
3. Click **Import**, choose **`database.sql`** from this folder, and click **Go**.
4. In VS Code, open the built-in terminal (`Ctrl + ~`) and type:
   ```bash
   npm install
   node server.js
   ```
5. Open **`http://localhost:5000`** in your browser.

---

## 🔑 One-Click Demo Credentials (For Examiner Demo)

On the `login.html` page, you can click the quick demo buttons:
- **Customer**: `john@example.com` / `user123`
- **Staff**: `staff1@queue.com` / `staff123`
- **Admin**: `admin@queue.com` / `admin123`
