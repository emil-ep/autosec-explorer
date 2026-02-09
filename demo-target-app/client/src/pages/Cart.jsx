import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Cart = () => {
    const [cartItems, setCartItems] = useState([]);
    const { token } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const fetchCart = async () => {
            try {
                const response = await fetch('http://localhost:4000/api/cart', {
                    headers: { 'Authorization': token }
                });
                if (response.ok) {
                    const data = await response.json();
                    setCartItems(data);
                }
            } catch (error) {
                console.error('Failed to fetch cart', error);
            }
        };

        if (token) fetchCart();
    }, [token]);

    const handleCheckout = async () => {
        try {
            const response = await fetch('http://localhost:4000/api/checkout', {
                method: 'POST',
                headers: { 'Authorization': token }
            });
            if (response.ok) {
                alert('Checkout successful!');
                setCartItems([]);
                navigate('/dashboard');
            } else {
                alert('Checkout failed');
            }
        } catch (error) {
            console.error('Error during checkout', error);
        }
    };

    return (
        <div className="cart-container">
            <h2>Your Cart</h2>
            <Link to="/dashboard">Back to Dashboard</Link>
            {cartItems.length === 0 ? (
                <p>Your cart is empty.</p>
            ) : (
                <>
                    <ul>
                        {cartItems.map((item, index) => (
                            <li key={index}>
                                {item.name} - ${item.price}
                            </li>
                        ))}
                    </ul>
                    <button onClick={handleCheckout}>Checkout</button>
                </>
            )}
        </div>
    );
};

export default Cart;
