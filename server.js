const express = require('express');
const Razorpay = require('razorpay');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');
const nodemailer = require('nodemailer');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); 

// Initialize SQLite database
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) console.error("Database error:", err.message);
    else {
        // Upgrade table dynamically if needed (Mock mode for ease of use)
        db.run(`CREATE TABLE IF NOT EXISTS transactions_v2 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id TEXT UNIQUE,
            subject TEXT,
            amount INTEGER,
            status TEXT,
            email TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        console.log("Database connected & configured.");
    }
});

// Configure Custom Razorpay
const razorpay = new Razorpay({
    key_id: 'rzp_test_SbhJ84xKetqmsr',
    key_secret: 'k2OQKBXK1hrOuQEp2NunMic6'    
});

// Mailer Setup (Zero-config Ethereal Test Account for automatic demoing)
async function sendDocumentEmail(userEmail, subjectName) {
    try {
        // Automatically generate an ethereal test account for demonstration
        let testAccount = await nodemailer.createTestAccount();
        
        let transporter = nodemailer.createTransport({
            host: "smtp.ethereal.email",
            port: 587,
            secure: false,
            auth: {
                user: testAccount.user, 
                pass: testAccount.pass  
            }
        });

        // Email Configuration
        let info = await transporter.sendMail({
            from: '"GATE CSE Master Notes" <delivery@gatenotes.com>',
            to: userEmail,
            subject: `✔ Your Notes are Here: ${subjectName} (GATE 2025)`,
            html: `
                <div style="font-family: Arial; padding: 20px; background: #0b0f19; color: white;">
                    <h2 style="color: #8b5cf6;">Success! Payment Verified.</h2>
                    <p>Hello,</p>
                    <p>Thank you for purchasing the <b>${subjectName}</b> bundle containing Full Notes, Short Notes, and the Master Formula Sheet.</p>
                    <p>Click the secure link below to download your Master PDF Documents:</p>
                    <a href="#" style="background: #ec4899; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">Download Document PDF</a>
                    <br><br>
                    <p>Good luck with your GATE 2025 Preparation!</p>
                </div>
            `
        });

        console.log(`\n===========================================`);
        console.log(`📩 EMAIL SENT TO: ${userEmail}`);
        console.log(`🌐 PREVIEW YOUR EMAIL AT THIS LINK: ${nodemailer.getTestMessageUrl(info)}`);
        console.log(`===========================================\n`);
    } catch (err) {
        console.error("Mail error:", err);
    }
}

// Create Order Route
app.post('/create-order', async (req, res) => {
    try {
        const { subject } = req.body;
        
        // Dynamically assign price: ₹5 for Demo Note, ₹99 for all other modules
        const amount = (subject === 'Demo Note') ? 5 : 99; 
        
        const options = {
            amount: amount * 100, // exact rupees mapped to paise
            currency: 'INR',
            receipt: 'receipt_' + Math.random().toString(36).substring(7)
        };
        const order = await razorpay.orders.create(options);
        
        db.run(`INSERT INTO transactions_v2 (order_id, subject, amount, status) VALUES (?, ?, ?, ?)`, 
            [order.id, subject || 'All Subjects Bundle', amount, 'created']);

        res.json({ ...order, trackedSubject: subject });
    } catch (err) {
        res.status(500).json({ error: err.error ? err.error.description : err.message });
    }
});

// Verify Payment Route (Handles both Real & Mock)
app.post('/verify-payment', async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id } = req.body;
    
    try {
        // Fetch genuine payment securely from Razorpay API to obtain the email address they typed!
        const paymentDetails = await razorpay.payments.fetch(razorpay_payment_id);
        const secureUserEmail = paymentDetails.email;

        // Update DB to Paid, logging their secure email
        db.run(`UPDATE transactions_v2 SET status = 'paid', email = ? WHERE order_id = ?`, 
            [secureUserEmail, razorpay_order_id], function(err) {
            if (err) return res.status(500).json({ status: 'error' });
            
            // Fetch the user's data to send the Document Email
            db.get(`SELECT subject FROM transactions_v2 WHERE order_id = ?`, [razorpay_order_id], (err, row) => {
                if (!err && row) {
                    // Instantly Send their PDF Document Link via Email Async!
                    sendDocumentEmail(secureUserEmail, row.subject);
                }
                res.json({ status: 'success' });
            });
        });
    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});

// --- Gorgeous Admin Dashboard to see Purchaser Details ---
app.get('/admin', (req, res) => {
    db.all(`SELECT * FROM transactions_v2 ORDER BY created_at DESC`, [], (err, rows) => {
        if (err) return res.send("Error Database: " + err.message);
        
        let rowsHtml = '';
        rows.forEach(r => {
            let statusBadge = r.status === 'paid' 
                ? `<span class="status-paid">● PAID</span>` 
                : `<span class="status-created">○ PENDING</span>`;
                
            rowsHtml += `<tr>
                <td style="color: var(--text-muted)">#${r.id}</td>
                <td style="font-family: monospace; color: var(--text-muted); font-size: 0.9rem;">${r.order_id}</td>
                <td style="font-weight: bold; color: white;">${r.subject}</td>
                <td style="font-weight: 800; color: #10b981;">₹${r.amount}</td>
                <td>${statusBadge}</td>
                <td style="color: #cbd5e1;">${r.email || '<i style="opacity: 0.5">Waiting...</i>'}</td>
                <td style="color: var(--text-muted); font-size: 0.9rem;">${new Date(r.created_at).toLocaleString()}</td>
            </tr>`;
        });

        let html = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Admin Panel - GATE CSE</title>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=Outfit:wght@500;700;900&display=swap" rel="stylesheet">
            <link rel="stylesheet" href="/styles.css">
            <style>
                .admin-container { padding: 8rem 5% 4rem; min-height: 100vh; }
                .admin-table { width: 100%; border-collapse: collapse; margin-top: 1rem; color: var(--text-main); }
                .admin-table th { background: rgba(139, 92, 246, 0.15); padding: 18px; text-align: left; font-family: 'Outfit', sans-serif; font-size: 1.1rem; border-bottom: 2px solid var(--accent-1); color: white;}
                .admin-table td { padding: 16px; border-bottom: 1px solid var(--glass-border); transition: background 0.3s; }
                .admin-table tr:hover td { background: rgba(255, 255, 255, 0.05); }
                .status-paid { color: #10b981; font-weight: bold; background: rgba(16, 185, 129, 0.15); padding: 5px 12px; border-radius: 20px; font-size: 0.85rem;}
                .status-created { color: #f59e0b; font-weight: bold; background: rgba(245, 158, 11, 0.15); padding: 5px 12px; border-radius: 20px; font-size: 0.85rem;}
            </style>
        </head>
        <body>
            <div class="blob shape1"></div>
            <div class="blob shape2"></div>
            <nav class="navbar">
                <div class="logo">GATE<span>CSE</span> <i>Admin</i></div>
                <a href="/" class="nav-buy-btn">Back to Store</a>
            </nav>
            <div class="admin-container">
                <div class="glass-card animate-slide-up" style="max-width: 1200px; margin: 0 auto;">
                    <h2 class="hero-title" style="font-size: 2.8rem; margin-bottom: 0.5rem;"><span class="gradient-text">Transactions Dashboard</span></h2>
                    <p style="color: var(--text-muted); margin-bottom: 2.5rem; font-size: 1.1rem;">Real-time secure tracking of all purchased notes and checkout attempts.</p>
                    
                    <div style="overflow-x: auto; border-radius: 12px; border: 1px solid var(--glass-border);">
                        <table class="admin-table">
                            <tr>
                                <th>T-ID</th><th>Razorpay Ref</th><th>Purchased Module</th><th>Price</th><th>Status</th><th>Client Email Address</th><th>Timestamp</th>
                            </tr>
                            ${rowsHtml}
                        </table>
                    </div>
                </div>
            </div>
        </body>
        </html>`;
        
        res.send(html);
    });
});

app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'index.html')); });

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Payment Server running! Accessible on http://localhost:${PORT}`);
});
