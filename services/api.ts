const API_BASE = 'http://localhost:3000/api/scan';

export const api = {
    createProfile: async (profile: any) => {
        const res = await fetch(`${API_BASE}/profile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profile)
        });
        return res.json();
    },

    startScan: async (profileId: string) => {
        const res = await fetch(`${API_BASE}/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId })
        });
        return res.json();
    },

    getScanStatus: async (scanId: string) => {
        const res = await fetch(`${API_BASE}/${scanId}/status`);
        return res.json();
    },

    reportVulnerability: async (scanId: string, vulnerability: any) => {
        const res = await fetch(`${API_BASE}/${scanId}/vulnerability`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(vulnerability)
        });
        return res.json();
    },

    // Keep a compatible fetch signature if needed for other parts, or replace usages
    fetch: async (url: string, options?: any) => {
        // This might be used for direct interaction if the frontend needs to verify things
        // For now, we rely on the backend crawler.
        return fetch(url, options);
    }
};
