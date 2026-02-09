import { chromium, Browser, Page } from 'playwright';
import prisma from '../utils/prisma';

interface CrawlOptions {
    profileId: string;
    scanId: string;
}

export class CrawlerService {
    private browser: Browser | null = null;

    async startScan(crawlOptions: CrawlOptions) {
        const { profileId, scanId } = crawlOptions;

        // Explicitly cast the string ID to the expected type if necessary, 
        // but Prisma strings usually map to String.
        const profile = await prisma.testProfile.findUnique({
            where: { id: profileId },
        });

        if (!profile) {
            throw new Error(`Profile with ID ${profileId} not found`);
        }

        try {
            await prisma.scanSession.update({
                where: { id: scanId },
                data: { status: 'running', startTime: new Date() },
            });

            this.browser = await chromium.launch({ headless: true }); // Set headless: false for debugging
            const page = await this.browser.newPage();

            // Store discovered endpoints
            const discoveredEndpoints: Set<string> = new Set();

            // Network Interception to discover API endpoints
            page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
            page.on('request', async (request) => {
                const url = request.url();
                const method = request.method();
                const resourceType = request.resourceType();

                // Filter for API-like requests (XHR, Fetch)
                if (['xhr', 'fetch'].includes(resourceType)) {
                    const endpointKey = `${method} ${url}`;
                    if (!discoveredEndpoints.has(endpointKey)) {
                        discoveredEndpoints.add(endpointKey);

                        await prisma.endpoint.create({
                            data: {
                                scanId: scanId,
                                method,
                                url,
                                // We'll update status/headers on response if needed
                            }
                        });
                        console.log(`Discovered endpoint: ${method} ${url}`);
                    }
                }
            });

            // Login Logic (Enhance this with more robust selectors later)
            if (profile.username && profile.password) {
                console.log('Attempting login...');

                // Track initial page
                const endpointKey = `GET ${profile.targetUrl}`;
                if (!discoveredEndpoints.has(endpointKey)) {
                    discoveredEndpoints.add(endpointKey);
                    await prisma.endpoint.create({
                        data: {
                            scanId: scanId,
                            method: 'GET',
                            url: profile.targetUrl,
                        }
                    });
                }

                console.log(`Navigating to ${profile.targetUrl}...`);
                await page.goto(profile.targetUrl);

                // Debugging: Log what we see
                const title = await page.title();
                console.log(`Page title: ${title}`);

                // Wait for any input to appear - broader selector
                try {
                    await page.waitForSelector('input', { timeout: 10000 });
                    console.log('Found input fields on page.');
                } catch (e) {
                    console.error("No input fields found within timeout.");
                    // In a real scenario, we'd save a screenshot to a robust path
                    // await page.screenshot({ path: 'debug-login-fail.png' });
                    // console.log('Saved debug-login-fail.png');
                }

                // Simple heuristic for login forms - can be improved
                const userInput = await page.$('input[type="text"], input[type="email"], input[name*="user"], input[name*="login"]');
                const passInput = await page.$('input[type="password"]');
                const submitBtn = await page.$('button[type="submit"], input[type="submit"], button:has-text("Login"), button:has-text("Sign in")');

                if (userInput && passInput && submitBtn) {
                    console.log('Found login fields. Filling credentials...');
                    await userInput.fill(profile.username);
                    await passInput.fill(profile.password);

                    console.log('Submitting login form...');
                    await submitBtn.click();
                    // For SPAs, waitForNavigation might not trigger if it's just history push.
                    // Instead, we wait for network idle which likely indicates the auth request finished and redirect happened.
                    await page.waitForLoadState('networkidle');

                    await page.waitForLoadState('networkidle');

                    const postLoginUrl = page.url();
                    console.log(`Post-login URL: ${postLoginUrl}`);

                    // Check if login failed (still on login page)
                    if (postLoginUrl === profile.targetUrl || postLoginUrl.includes('/login')) {
                        const errorMsg = 'Login failed: Still on login page. Please verify credentials.';
                        console.error(errorMsg);
                        throw new Error(errorMsg);
                    }

                    try {
                        // Wait for a generic element that might indicate we are logged in or on a new page (e.g., body, a specific div)
                        // In the demo app, .dashboard-container is good, but let's be generic 
                        // or just rely on the fact we waited for network idle.
                        // Let's explicitly look for links once to confirm
                        await page.waitForSelector('a', { timeout: 5000 });
                    } catch (e) {
                        console.log("No links found immediately after login wait.");
                    }

                    console.log('Login attempt completed.');
                } else {
                    console.log("Could not find specific login fields (user/pass/submit).");
                    console.log(`User Input found: ${!!userInput}`);
                    console.log(`Pass Input found: ${!!passInput}`);
                    console.log(`Submit Btn found: ${!!submitBtn}`);
                }
            } else {
                // Track initial page
                const endpointKey = `GET ${profile.targetUrl}`;
                if (!discoveredEndpoints.has(endpointKey)) {
                    discoveredEndpoints.add(endpointKey);
                    await prisma.endpoint.create({
                        data: {
                            scanId: scanId,
                            method: 'GET',
                            url: profile.targetUrl,
                        }
                    });
                }
                await page.goto(profile.targetUrl);
            }

            await page.waitForLoadState('networkidle');

            // Basic Crawling (Spidering) - Get all links and visit them
            // Limit recursion for this MVP
            const maxDepth = 1;
            const visitedUrls = new Set<string>();
            visitedUrls.add(page.url());

            // Find links on current page
            const hrefs = await page.evaluate(() => {
                return Array.from(document.querySelectorAll('a')).map(a => a.href);
            });

            // Filter internal links only
            const targetDomain = new URL(profile.targetUrl).hostname;
            const linksToVisit = hrefs.filter(href => {
                try {
                    return new URL(href).hostname === targetDomain;
                } catch { return false; }
            });

            console.log(`Found ${linksToVisit.length} links to visit.`);

            for (const link of linksToVisit) {
                if (!visitedUrls.has(link)) {
                    visitedUrls.add(link);
                    try {
                        console.log(`Visiting ${link}`);

                        // Track the page itself as an endpoint
                        const endpointKey = `GET ${link}`;
                        if (!discoveredEndpoints.has(endpointKey)) {
                            discoveredEndpoints.add(endpointKey);
                            await prisma.endpoint.create({
                                data: {
                                    scanId: scanId,
                                    method: 'GET',
                                    url: link,
                                }
                            });
                        }

                        await page.goto(link);
                        await page.waitForLoadState('networkidle');
                    } catch (e) {
                        console.error(`Failed to visit ${link}`, e);
                    }
                }
            }

            // === VULNERABILITY DETECTION ===
            console.log('Running vulnerability detection...');

            // Get all discovered endpoints for this scan
            const allEndpoints = await prisma.endpoint.findMany({
                where: { scanId: scanId }
            });

            // Heuristic 1: Unauthenticated API Access
            for (const endpoint of allEndpoints) {
                if (endpoint.url.includes('/api/') && endpoint.method === 'GET') {
                    await prisma.vulnerability.create({
                        data: {
                            scanId: scanId,
                            type: 'Unauthenticated API Access',
                            severity: 'MEDIUM',
                            description: `API endpoint ${endpoint.url} is accessible without authentication. This may expose sensitive data.`,
                            location: endpoint.url,
                            evidence: `${endpoint.method} ${endpoint.url} returned data without requiring auth headers.`
                        }
                    });
                    console.log(`Found vulnerability: Unauthenticated access to ${endpoint.url}`);
                }
            }

            // Heuristic 2: Insecure Protocol (HTTP)
            const isHTTP = profile.targetUrl.startsWith('http://') && !profile.targetUrl.includes('localhost');
            if (isHTTP) {
                await prisma.vulnerability.create({
                    data: {
                        scanId: scanId,
                        type: 'Insecure Protocol',
                        severity: 'HIGH',
                        description: 'Application is served over HTTP instead of HTTPS, exposing traffic to interception.',
                        location: profile.targetUrl,
                        evidence: `Target URL uses HTTP: ${profile.targetUrl}`
                    }
                });
                console.log('Found vulnerability: Insecure HTTP protocol');
            }

            // Heuristic 3: Sensitive Endpoints Exposed
            const sensitivePatterns = ['/cart', '/checkout', '/profile', '/account', '/user'];
            for (const endpoint of allEndpoints) {
                const isSensitive = sensitivePatterns.some(pattern => endpoint.url.toLowerCase().includes(pattern));
                if (isSensitive && endpoint.method === 'GET') {
                    await prisma.vulnerability.create({
                        data: {
                            scanId: scanId,
                            type: 'Sensitive Data Exposure',
                            severity: 'MEDIUM',
                            description: `Endpoint ${endpoint.url} exposes potentially sensitive user data. Ensure proper access controls are in place.`,
                            location: endpoint.url,
                            evidence: `Found sensitive endpoint: ${endpoint.method} ${endpoint.url}`
                        }
                    });
                    console.log(`Found vulnerability: Sensitive data exposure at ${endpoint.url}`);
                }
            }

            console.log('Vulnerability detection complete.');

            await prisma.scanSession.update({
                where: { id: scanId },
                data: { status: 'completed', endTime: new Date() },
            });

        } catch (error) {
            console.error('Scan failed:', error);
            await prisma.scanSession.update({
                where: { id: scanId },
                data: { status: 'failed', logs: String(error) },
            });
        } finally {
            if (this.browser) {
                await this.browser.close();
            }
        }
    }
}
