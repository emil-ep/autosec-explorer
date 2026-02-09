import express from 'express';
import prisma from '../utils/prisma';
import { CrawlerService } from '../services/crawler';

const router = express.Router();
const crawler = new CrawlerService();

// Create a new Test Profile
router.post('/profile', async (req, res) => {
    try {
        const { name, targetUrl, username, password } = req.body;
        const profile = await prisma.testProfile.create({
            data: { name, targetUrl, username, password },
        });
        res.json(profile);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create profile' });
    }
});

// List all Test Profiles
router.get('/profiles', async (req, res) => {
    try {
        const profiles = await prisma.testProfile.findMany();
        res.json(profiles);
    } catch (error) {
        res.status(500).json({ error: 'Failed to list profiles' });
    }
});

// Start a Scan
router.post('/start', async (req, res) => {
    try {
        const { profileId } = req.body;

        // Create a new scan session
        const scanSession = await prisma.scanSession.create({
            data: {
                profileId,
                status: 'pending',
            },
        });

        // Start crawling asynchronously
        crawler.startScan({ profileId, scanId: scanSession.id }).catch(err => {
            console.error('Async crawler error:', err);
        });

        res.json(scanSession);

    } catch (error) {
        console.error('Failed to start scan:', error);
        res.status(500).json({ error: 'Failed to start scan' });
    }
});

// Save a Vulnerability
router.post('/:id/vulnerability', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, severity, description, endpointId, evidence, remediation } = req.body;

        const vulnerability = await prisma.vulnerability.create({
            data: {
                scanId: id,
                type: title,
                severity,
                description,
                location: endpointId,
                evidence,
                // remediation is not in schema yet, adding it to description or ignoring
            }
        });

        res.json(vulnerability);
    } catch (error) {
        console.error('Failed to save vulnerability:', error);
        res.status(500).json({ error: 'Failed to save vulnerability' });
    }
});

// Get Scan Status
router.get('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const scan = await prisma.scanSession.findUnique({
            where: { id },
            include: {
                endpoints: true,
                vulnerabilities: true,
            }
        });

        if (!scan) {
            return res.status(404).json({ error: 'Scan not found' });
        }

        res.json(scan);
    } catch (error) {
        res.status(500).json({ error: 'Failed to get scan status' });
    }
});

// Get list of reports (completed scans)
router.get('/reports', async (req, res) => {
    try {
        const scans = await prisma.scanSession.findMany({
            where: { status: 'completed' },
            include: {
                profile: true,
                _count: {
                    select: { endpoints: true, vulnerabilities: true }
                }
            },
            orderBy: { startTime: 'desc' }
        });
        res.json(scans);
    } catch (error) {
        res.status(500).json({ error: 'Failed to list reports' });
    }
});

// Get Vulnerabilities for a Scan
router.get('/:id/vulnerabilities', async (req, res) => {
    try {
        const { id } = req.params;
        const vulnerabilities = await prisma.vulnerability.findMany({
            where: { scanId: id },
            orderBy: { detectedAt: 'desc' }
        });
        res.json(vulnerabilities);
    } catch (error) {
        console.error('Failed to fetch vulnerabilities:', error);
        res.status(500).json({ error: 'Failed to fetch vulnerabilities' });
    }
});

// Generate Report (PDF)
router.get('/:id/report', async (req, res) => {
    try {
        const { id } = req.params;
        const { generatePDFReport } = await import('../utils/pdfReportGenerator');

        const pdfBuffer = await generatePDFReport(id);

        // Set headers for PDF download
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Length', pdfBuffer.length);
        res.setHeader('Content-Disposition', `attachment; filename="security-report-${id}.pdf"`);
        res.end(pdfBuffer);
    } catch (error) {
        console.error('Failed to generate report:', error);
        res.status(500).json({ error: 'Failed to generate report' });
    }
});

export default router;
