import prisma from './utils/prisma';
import { CrawlerService } from './services/crawler';

async function main() {
    console.log('Starting verification...');

    // 1. Create Profile
    console.log('Creating Test Profile...');
    const profile = await prisma.testProfile.create({
        data: {
            name: 'Verification Test',
            targetUrl: 'http://example.com', // Use a safe public URL
            username: 'test',
            password: '123'
        }
    });
    console.log('Profile created:', profile.id);

    // 2. Start Scan
    console.log('Starting Scan...');
    const scan = await prisma.scanSession.create({
        data: {
            profileId: profile.id,
            status: 'pending'
        }
    });
    console.log('Scan created:', scan.id);

    const crawler = new CrawlerService();

    // Run crawler (sync for test)
    console.log('Running Crawler...');
    await crawler.startScan({ profileId: profile.id, scanId: scan.id });
    console.log('Crawler finished.');

    // 3. Verify Results
    const updatedScan = await prisma.scanSession.findUnique({
        where: { id: scan.id },
        include: { endpoints: true }
    });

    console.log('Scan Status:', updatedScan?.status);
    console.log('Discovered Endpoints:', updatedScan?.endpoints.length);
    console.log('Endpoints:', updatedScan?.endpoints.map(e => e.url));

    // 4. Report Vulnerability (Mock)
    console.log('Reporting Vulnerability...');
    const vuln = await prisma.vulnerability.create({
        data: {
            scanId: scan.id,
            type: 'Test Vuln',
            severity: 'LOW',
            description: 'This is a test vulnerability',
        }
    });
    console.log('Vulnerability reported:', vuln.id);
}

main()
    .catch(e => {
        console.error(e);
        // process.exit(1);
        console.log("Exiting with error");
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
