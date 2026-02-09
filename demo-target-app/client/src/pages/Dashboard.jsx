import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Dashboard = () => {
    const [products, setProducts] = useState([]);
    const { token, logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await fetch('http://localhost:4000/api/products');
                const data = await response.json();
                setProducts(data);
            } catch (error) {
                console.error('Failed to fetch products', error);
            }
        };

        fetchProducts();
    }, []);

    const addToCart = async (productId) => {
        try {
            const response = await fetch('http://localhost:4000/api/cart', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token
                },
                body: JSON.stringify({ productId })
            });
            if (response.ok) {
                alert('Added to cart!');
            } else {
                alert('Failed to add to cart');
            }
        } catch (error) {
            console.error('Error adding to cart', error);
        }
    };

    const addToWishlist = async (productId) => {
        try {
            const response = await fetch('http://localhost:4000/api/wishlist', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token
                },
                body: JSON.stringify({ productId })
            });
            if (response.ok) {
                alert('Added to wishlist!');
            } else {
                const data = await response.json();
                alert(data.error || 'Failed to add to wishlist');
            }
        } catch (error) {
            console.error('Error adding to wishlist', error);
        }
    };

    return (
        <div className="dashboard-container">
            <header>
                <h1>Product Dashboard</h1>
                <nav>
                    <Link to="/cart" style={{ marginRight: '10px' }}>View Cart</Link>
                    <Link to="/wishlist" style={{ marginRight: '10px' }}>Wishlist</Link>
                    <Link to="/orders" style={{ marginRight: '10px' }}>Orders</Link>
                    <button onClick={logout}>Logout</button>
                </nav>
            </header>
            <div className="product-grid">
                {products.map(product => (
                    <div key={product.id} className="product-card">
                        <img src={product.image} alt={product.name} />
                        <h3>{product.name}</h3>
                        <p>${product.price}</p>
                        <div style={{ display: 'flex', gap: '5px' }}>
                            <button onClick={() => addToCart(product.id)}>Add to Bag</button>
                            <button onClick={() => addToWishlist(product.id)}>♥ Wishlist</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Dashboard;
