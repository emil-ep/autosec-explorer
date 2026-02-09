const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 4000;

app.use(cors());
app.use(bodyParser.json());

// --- Mock Data ---

const USERS = [
    { username: 'testuser', password: 'password123', token: 'user-token-123' }
];

const PRODUCTS = [
    { id: 1, name: 'Vulnerable Vacuum', price: 100, image: 'https://via.placeholder.com/150' },
    { id: 2, name: 'Insecure Iron', price: 50, image: 'https://via.placeholder.com/150' },
    { id: 3, name: 'Broken Blender', price: 75, image: 'https://via.placeholder.com/150' },
];

let CARTS = {}; // Simple in-memory cart: { 'user-token': [items] }
let WISHLISTS = {}; // Wishlist storage: { 'user-token': [items] }
let ORDERS = {}; // Order history: { 'user-token': [orders] }

// --- Middleware ---

const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader) {
        // Simple token check
        req.userToken = authHeader;
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
};

// --- Routes ---

app.get('/', (req, res) => {
    res.send('Demo Target App API Running');
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = USERS.find(u => u.username === username && u.password === password);

    if (user) {
        res.json({ token: user.token, username: user.username });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

app.get('/api/products', (req, res) => {
    res.json(PRODUCTS);
});

app.get('/api/cart', authenticate, (req, res) => {
    const cart = CARTS[req.userToken] || [];
    res.json(cart);
});

app.post('/api/cart', authenticate, (req, res) => {
    const { productId } = req.body;
    const product = PRODUCTS.find(p => p.id === productId);

    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }

    if (!CARTS[req.userToken]) {
        CARTS[req.userToken] = [];
    }

    CARTS[req.userToken].push(product);
    res.json({ message: 'Added to cart', cart: CARTS[req.userToken] });
});

app.post('/api/checkout', authenticate, (req, res) => {
    const cart = CARTS[req.userToken];
    if (!cart || cart.length === 0) {
        return res.status(400).json({ error: 'Cart is empty' });
    }

    // Create order
    const orderId = Math.floor(Math.random() * 10000);
    const total = cart.reduce((sum, item) => sum + item.price, 0);
    const order = {
        orderId,
        items: [...cart],
        total,
        date: new Date().toISOString()
    };

    // Store order
    if (!ORDERS[req.userToken]) {
        ORDERS[req.userToken] = [];
    }
    ORDERS[req.userToken].push(order);

    // Clear cart
    CARTS[req.userToken] = [];
    res.json({ message: 'Checkout successful!', order });
});

// Wishlist endpoints
app.get('/api/wishlist', authenticate, (req, res) => {
    const wishlist = WISHLISTS[req.userToken] || [];
    res.json(wishlist);
});

app.post('/api/wishlist', authenticate, (req, res) => {
    const { productId } = req.body;
    const product = PRODUCTS.find(p => p.id === productId);

    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }

    if (!WISHLISTS[req.userToken]) {
        WISHLISTS[req.userToken] = [];
    }

    // Check if already in wishlist
    if (WISHLISTS[req.userToken].find(p => p.id === productId)) {
        return res.status(400).json({ error: 'Already in wishlist' });
    }

    WISHLISTS[req.userToken].push(product);
    res.json({ message: 'Added to wishlist', wishlist: WISHLISTS[req.userToken] });
});

app.delete('/api/wishlist/:productId', authenticate, (req, res) => {
    const productId = parseInt(req.params.productId);

    if (!WISHLISTS[req.userToken]) {
        return res.status(404).json({ error: 'Wishlist is empty' });
    }

    WISHLISTS[req.userToken] = WISHLISTS[req.userToken].filter(p => p.id !== productId);
    res.json({ message: 'Removed from wishlist', wishlist: WISHLISTS[req.userToken] });
});

// Order history
app.get('/api/orders', authenticate, (req, res) => {
    const orders = ORDERS[req.userToken] || [];
    res.json(orders);
});

app.listen(PORT, () => {
    console.log(`Demo Target Server running on http://localhost:${PORT}`);
});
