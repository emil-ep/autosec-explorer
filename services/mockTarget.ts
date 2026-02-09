/**
 * This service simulates the responses of a vulnerable web application.
 * In a real app, this would be the actual fetch calls to the target URL.
 */

interface MockResponse {
  status: number;
  body: string | object;
  headers?: Record<string, string>;
}

const MOCK_DB = {
  users: {
    'testuser': { id: 101, name: 'Test User', role: 'user', balance: 5000 },
    'admin': { id: 1, name: 'Admin', role: 'admin', balance: 999999 }
  }
};

export const mockFetch = async (url: string, method: string, data?: any): Promise<MockResponse> => {
  // Simulate network latency
  await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 500));

  const path = url.replace("https://demo-bank.internal", "");

  // Authentication
  if (path === '/login' && method === 'POST') {
    if (data?.username === 'testuser' && data?.password === 'password') {
      return { status: 200, body: { token: 'mock_jwt_token_123', redirect: '/dashboard' } };
    }
    return { status: 401, body: { error: 'Invalid credentials' } };
  }

  // Authenticated Routes (Simulated check)
  // In a real crawler, we'd check cookies. Here we assume auth if we're calling these.

  if (method === 'GET') {
    switch (path) {
      case '/dashboard':
        return {
          status: 200,
          body: `
            <html>
              <title>Bank Dashboard</title>
              <nav>
                <a href="/profile">My Profile</a>
                <a href="/transfer">Transfer Funds</a>
                <a href="/api/transactions?uid=101">View History</a>
              </nav>
              <!-- Hidden Admin Link -->
              <!-- <a href="/admin/settings">Admin Settings</a> -->
              <script>const userId = 101;</script>
            </html>
          `
        };
      case '/profile':
        return {
          status: 200,
          body: `<form action="/api/updateProfile" method="POST"><input name="email" value="test@test.com" /></form>`
        };
      case '/transfer':
        return {
          status: 200,
          body: `<form id="transferForm"><input name="to_account" /><input name="amount" type="number" /></form>`
        };
      case '/api/transactions?uid=101':
        return { status: 200, body: { transactions: [{ id: 1, amount: -50 }, { id: 2, amount: -100 }] } };
      case '/api/transactions?uid=102': // IDOR Vulnerability
        return { status: 200, body: { transactions: [{ id: 99, amount: -9000, memo: "Secret Admin Tx" }] } };
      default:
        return { status: 404, body: 'Not Found' };
    }
  }

  if (method === 'POST') {
    if (path === '/api/transfer') {
        const amount = Number(data.amount);
        if (amount < 0) {
            // Logic Vulnerability
            return { status: 200, body: { success: true, newBalance: 5000 - amount, message: "Transfer successful" } };
        }
        return { status: 200, body: { success: true, newBalance: 5000 - amount } };
    }
  }

  return { status: 404, body: 'Not Found' };
};
