import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Wishlist = () => {
    const [wishlist, setWishlist] = useState([]);
    const { token } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchWishlist();
    }, []);

    const fetchWishlist = async () => {
        try {
            const response = await fetch('http://localhost:4000/api/wishlist', {
                headers: { 'Authorization': token }
            });
            if (response.ok) {
                const data = await response.json();
                setWishlist(data);
            }
        } catch (error) {
            console.error('Failed to fetch wishlist', error);
        }
    };

    const removeFromWishlist = async (productId) => {
        try {
            const response = await fetch(`http://localhost:4000/api/wishlist/${productId}`, {
                method: 'DELETE',
                headers: { 'Authorization': token }
            });
            if (response.ok) {
                fetchWishlist();
            }
        } catch (error) {
            console.error('Error removing from wishlist', error);
        }
    };

    const moveToCart = async (productId) => {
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
                await removeFromWishlist(productId);
                alert('Moved to cart!');
            }
        } catch (error) {
            console.error('Error moving to cart', error);
        }
    };

    return (
        <div className="wishlist-container">
            <header>
                <h1>My Wishlist</h1>
                <nav>
                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/cart">Cart</Link>
                    <Link to="/orders">Orders</Link>
                </nav>
            </header>

            {wishlist.length === 0 ? (
                <p>Your wishlist is empty.</p>
            ) : (
                <div className="wishlist-grid">
                    {wishlist.map(item => (
                        <div key={item.id} className="wishlist-card">
                            <img src={item.image} alt={item.name} />
                            <h3>{item.name}</h3>
                            <p>${item.price}</p>
                            <button onClick={() => moveToCart(item.id)}>Move to Cart</button>
                            <button onClick={() => removeFromWishlist(item.id)}>Remove</button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Wishlist;
