import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Orders = () => {
    const [orders, setOrders] = useState([]);
    const { token } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            const response = await fetch('http://localhost:4000/api/orders', {
                headers: { 'Authorization': token }
            });
            if (response.ok) {
                const data = await response.json();
                setOrders(data);
            }
        } catch (error) {
            console.error('Failed to fetch orders', error);
        }
    };

    return (
        <div className="orders-container">
            <header>
                <h1>Order History</h1>
                <nav>
                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/cart">Cart</Link>
                    <Link to="/wishlist">Wishlist</Link>
                </nav>
            </header>

            {orders.length === 0 ? (
                <p>No orders yet.</p>
            ) : (
                <div className="orders-list">
                    {orders.map(order => (
                        <div key={order.orderId} className="order-card">
                            <h3>Order #{order.orderId}</h3>
                            <p>Date: {new Date(order.date).toLocaleDateString()}</p>
                            <p>Total: ${order.total}</p>
                            <h4>Items:</h4>
                            <ul>
                                {order.items.map((item, idx) => (
                                    <li key={idx}>{item.name} - ${item.price}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Orders;
