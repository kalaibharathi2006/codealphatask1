const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
        return;
    }
    console.log('Connected to the SQLite database.');
    initializeSchema();
});

function initializeSchema() {
    db.serialize(() => {
        // Enable WAL for better performance
        db.run("PRAGMA journal_mode=WAL");

        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            price REAL NOT NULL,
            original_price REAL,
            image_url TEXT,
            image_url2 TEXT,
            image_url3 TEXT,
            category TEXT DEFAULT 'electronics',
            rating REAL DEFAULT 4.5,
            review_count INTEGER DEFAULT 100,
            badge TEXT,
            badge_type TEXT,
            stock INTEGER DEFAULT 50
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            total_amount REAL NOT NULL,
            status TEXT DEFAULT 'Pending',
            items TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            price REAL NOT NULL,
            FOREIGN KEY(order_id) REFERENCES orders(id),
            FOREIGN KEY(product_id) REFERENCES products(id)
        )`);

        // Seed products
        db.get("SELECT COUNT(*) AS count FROM products", (err, row) => {
            if (row && row.count === 0) {
                seedProducts();
            }
        });
    });
}

function seedProducts() {
    const products = [
        {
            name: "Sony WH-1000XM5 Headphones",
            description: "Industry-leading noise cancelling with the new Integrated Processor V1. Up to 30-hour battery life with quick charge. Crystal clear hands-free calling with 8 microphones.",
            price: 349.99, original_price: 399.99,
            image_url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=600&q=80",
            category: "audio", rating: 4.8, review_count: 2847,
            badge: "Best Seller", badge_type: ""
        },
        {
            name: "Keychron Q1 Pro Keyboard",
            description: "A fully assembled hot-swappable wireless mechanical keyboard with QMK/VIA support, gasket mount, RGB lighting, and CNC-machined aluminum body for an unparalleled typing experience.",
            price: 199.99,
            image_url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=600&q=80",
            category: "peripherals", rating: 4.9, review_count: 1203,
            badge: "New", badge_type: "new"
        },
        {
            name: "Apple Watch Ultra 2",
            description: "The most rugged and capable Apple Watch with precision dual-frequency GPS, up to 60 hours battery life, and a brilliant 2000-nit always-on Retina display. Built for extreme athletes.",
            price: 799.99, original_price: 849.99,
            image_url: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
            category: "wearables", rating: 4.7, review_count: 3421,
            badge: "Sale", badge_type: "sale"
        },
        {
            name: "Sony A7R V Full-Frame Camera",
            description: "61MP full-frame sensor, AI-powered subject recognition, 8-stop in-body image stabilization, and 4K 60p video. The ultimate camera for professionals demanding the very best.",
            price: 3899.99,
            image_url: "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80",
            category: "cameras", rating: 4.9, review_count: 887,
            badge: "Pro", badge_type: ""
        },
        {
            name: "Samsung T9 Portable SSD 2TB",
            description: "Blazing transfer speeds up to 2,000 MB/s with NVMe interface. IP65 water and dust resistant with AES 256-bit hardware encryption. Perfect for photographers and video editors.",
            price: 179.99, original_price: 219.99,
            image_url: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=600&q=80",
            category: "storage", rating: 4.6, review_count: 5621,
            badge: "Sale", badge_type: "sale"
        },
        {
            name: "Logitech G Pro X Superlight 2",
            description: "Legendary performance with the HERO 2 sensor at 32,000 DPI. Weighs less than 60g with zero compromises. Trusted by esports professionals worldwide for competitive gaming.",
            price: 159.99,
            image_url: "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1547394765-185e1e68f34e?auto=format&fit=crop&w=600&q=80",
            category: "gaming", rating: 4.8, review_count: 4231,
            badge: "Best Seller", badge_type: ""
        },
        {
            name: "Bose QuietComfort Earbuds II",
            description: "World-class noise cancellation personalized to your ears. OpenAudio technology delivers immersive sound. Up to 6 hours on a charge with 3 additional charges in the case.",
            price: 249.99, original_price: 299.99,
            image_url: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=600&q=80",
            category: "audio", rating: 4.7, review_count: 1876,
            badge: "Sale", badge_type: "sale"
        },
        {
            name: "ASUS ROG Ally Gaming Handheld",
            description: "The most powerful gaming handheld ever built. AMD Ryzen Z1 Extreme processor, 1080p 120Hz display, Windows 11, and access to your entire PC game library anywhere.",
            price: 699.99,
            image_url: "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=600&q=80",
            category: "gaming", rating: 4.5, review_count: 2134,
            badge: "New", badge_type: "new"
        },
        {
            name: "DJI Pocket 3 Creator Combo",
            description: "3-axis stabilized 4K/120fps camera in the palm of your hand. 1-inch CMOS sensor, ActiveTrack 360°, and 166-minute battery life. The creator's ultimate companion.",
            price: 579.99,
            image_url: "https://images.unsplash.com/photo-1473968512647-3e447244af8f?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1526618583884-4f36f1c2ebb4?auto=format&fit=crop&w=600&q=80",
            category: "cameras", rating: 4.8, review_count: 923,
            badge: "New", badge_type: "new"
        },
        {
            name: "Samsung 990 Pro NVMe SSD 4TB",
            description: "PCIe 4.0 NVMe with sequential read speeds up to 7,450 MB/s. The fastest SSD for PC enthusiasts, creative professionals, and gamers who refuse to wait.",
            price: 329.99, original_price: 399.99,
            image_url: "https://images.unsplash.com/photo-1563706810-9d7b9d7a9e3d?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1618410320928-25b4fb2c2a0e?auto=format&fit=crop&w=600&q=80",
            category: "storage", rating: 4.9, review_count: 3421,
            badge: "Sale", badge_type: "sale"
        },
        {
            name: "Logitech MX Master 3S Mouse",
            description: "8K DPI laser sensor works on any surface including glass. MagSpeed electromagnetic scrolling. Quiet clicks. Works on 3 devices simultaneously with Easy-Switch button.",
            price: 99.99,
            image_url: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80",
            category: "peripherals", rating: 4.8, review_count: 8943,
            badge: "Best Seller", badge_type: ""
        },
        {
            name: "Garmin Fenix 7 Solar",
            description: "Multi-sport GPS smartwatch with built-in solar charging for unlimited battery life. Advanced health and fitness metrics including Body Battery, SpO2, and Recovery Advisor.",
            price: 699.99, original_price: 799.99,
            image_url: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=600&q=80",
            image_url2: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=600&q=80",
            category: "wearables", rating: 4.7, review_count: 2187,
            badge: "Sale", badge_type: "sale"
        }
    ];

    const stmt = db.prepare(`INSERT INTO products
        (name, description, price, original_price, image_url, image_url2, image_url3, category, rating, review_count, badge, badge_type)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);

    products.forEach(p => {
        stmt.run(
            p.name, p.description, p.price, p.original_price || null,
            p.image_url, p.image_url2 || null, p.image_url3 || null,
            p.category, p.rating, p.review_count,
            p.badge || null, p.badge_type || null
        );
    });

    stmt.finalize(() => {
        console.log(`✅ Seeded ${products.length} products.`);
    });
}

module.exports = db;
