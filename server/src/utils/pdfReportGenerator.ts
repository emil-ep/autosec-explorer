import PDFDocument from 'pdfkit';
import prisma from './prisma';

export async function generatePDFReport(scanId: string): Promise<Buffer> {
    const scan = await prisma.scanSession.findUnique({
        where: { id: scanId },
        include: {
            profile: true,
            endpoints: true,
            vulnerabilities: true
        }
    });

    if (!scan) {
        throw new Error('Scan not found');
    }

    const duration = scan.endTime && scan.startTime
        ? Math.round((scan.endTime.getTime() - scan.startTime.getTime()) / 1000)
        : 0;

    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50 });
            const chunks: Buffer[] = [];

            doc.on('data', (chunk) => chunks.push(chunk));
            doc.on('end', () => {
                const result = Buffer.concat(chunks);
                resolve(result);
            });
            doc.on('error', (err) => {
                reject(err);
            });

            // Title
            doc.fontSize(24).font('Helvetica-Bold').text('Security Scan Report', { align: 'center' });
            doc.moveDown(1.5);

            // Scan Summary Section
            doc.fontSize(18).font('Helvetica-Bold').text('Scan Summary');
            doc.moveDown(0.5);

            doc.fontSize(11).font('Helvetica');
            doc.text(`Target URL: ${scan.profile.targetUrl}`);
            doc.text(`Scan ID: ${scan.id}`);
            doc.text(`Status: ${scan.status.toUpperCase()}`);
            doc.text(`Start Time: ${scan.startTime.toLocaleString()}`);
            doc.text(`End Time: ${scan.endTime?.toLocaleString() || 'N/A'}`);
            doc.text(`Duration: ${duration}s`);
            doc.text(`Endpoints Found: ${scan.endpoints.length}`);
            doc.text(`Vulnerabilities Found: ${scan.vulnerabilities.length}`);
            doc.moveDown(1.5);

            // Discovered Endpoints Section
            doc.fontSize(18).font('Helvetica-Bold').text('Discovered Endpoints');
            doc.moveDown(0.5);

            if (scan.endpoints.length === 0) {
                doc.fontSize(11).font('Helvetica').text('No endpoints discovered.');
            } else {
                doc.fontSize(10).font('Helvetica');
                scan.endpoints.forEach((endpoint, idx) => {
                    doc.text(`${idx + 1}. [${endpoint.method}] ${endpoint.url}`);
                    doc.fontSize(9).fillColor('#666666').text(`   Discovered: ${endpoint.discoveredAt.toLocaleString()}`);
                    doc.fillColor('#000000').fontSize(10);
                });
            }
            doc.moveDown(1.5);

            // Vulnerabilities Section
            doc.fontSize(18).font('Helvetica-Bold').text('Vulnerabilities');
            doc.moveDown(0.5);

            if (scan.vulnerabilities.length === 0) {
                doc.fontSize(11).font('Helvetica').fillColor('#006600').text('✓ No vulnerabilities detected');
                doc.fillColor('#000000');
            } else {
                scan.vulnerabilities.forEach((vuln, idx) => {
                    // Vulnerability header with severity color
                    const severityColor =
                        vuln.severity === 'CRITICAL' ? '#8B0000' :
                            vuln.severity === 'HIGH' ? '#CC0000' :
                                vuln.severity === 'MEDIUM' ? '#FF8800' :
                                    '#CCAA00';

                    doc.fontSize(14).font('Helvetica-Bold').fillColor(severityColor);
                    doc.text(`${idx + 1}. ${vuln.type} [${vuln.severity}]`);
                    doc.fillColor('#000000').fontSize(11).font('Helvetica');

                    doc.moveDown(0.3);
                    doc.text(`Description: ${vuln.description}`);
                    doc.text(`Location: ${vuln.location || 'N/A'}`);
                    doc.text(`Evidence: ${vuln.evidence || 'N/A'}`);
                    doc.fontSize(9).fillColor('#666666').text(`Detected: ${vuln.detectedAt.toLocaleString()}`);
                    doc.fillColor('#000000').fontSize(11);
                    doc.moveDown(1);
                });
            }
            doc.moveDown(1);

            // Recommendations Section
            doc.fontSize(18).font('Helvetica-Bold').text('Recommendations');
            doc.moveDown(0.5);
            doc.fontSize(11).font('Helvetica');

            const recommendations = [
                'Review all flagged vulnerabilities and implement recommended fixes',
                'Enforce HTTPS for all production deployments',
                'Implement proper authentication for all API endpoints',
                'Apply the principle of least privilege for data access',
                'Conduct regular security scans to catch new vulnerabilities'
            ];

            recommendations.forEach((rec, idx) => {
                doc.text(`${idx + 1}. ${rec}`);
            });

            doc.moveDown(2);
            doc.fontSize(9).fillColor('#666666').text('Report generated by AutoSec Explorer', { align: 'center' });

            doc.end();
        } catch (err) {
            reject(err);
        }
    });
}
