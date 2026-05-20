const express = require('express');
const { chromium } = require('playwright');
const axios = require('axios');
require('dotenv').config();

const app = express();
const fs = require('fs');
const util = require('util');
const logFile = fs.createWriteStream('/app/scraper.log', { flags: 'a' });
const logStdout = process.stdout;

console.log = function () {
  logFile.write(util.format.apply(null, arguments) + '\n');
  logStdout.write(util.format.apply(null, arguments) + '\n');
}
console.error = console.log;

// Log all requests
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    console.log('Headers:', JSON.stringify(req.headers));
    next();
});

app.use(express.json());

const PORT = process.env.PORT || 3000;
const INTERNAL_TOKEN = process.env.SCRAPER_INTERNAL_TOKEN;

console.log('INTERNAL_TOKEN is set:', !!INTERNAL_TOKEN);

const auth = (req, res, next) => {
    const token = req.headers['authorization'];
    console.log('Received token:', token);
    console.log('Expected token:', `Bearer ${INTERNAL_TOKEN}`);
    if (token !== `Bearer ${INTERNAL_TOKEN}`) {
        console.log('Auth failed');
        return res.status(403).json({ error: 'Unauthorized' });
    }
    console.log('Auth success');
    next();
};

app.post('/scrape', auth, async (req, res) => {
    console.log('Body:', JSON.stringify(req.body));
    const { targets, callback_url, user_agent, extra_headers, proxy, http_version, session_id } = req.body;

    if (!targets || !callback_url) {
        return res.status(400).json({ error: 'Missing targets or callback_url' });
    }

    res.json({ message: 'Scraping started' });

    (async () => {
        let browser;
        try {
            console.log('Launching browser...');
            const launchOptions = { 
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox']
            };

            if (proxy) {
                console.log('Using proxy:', proxy);
                launchOptions.proxy = { server: proxy };
            }

            if (http_version === '1.1') {
                launchOptions.args.push('--disable-http2');
            }

            browser = await chromium.launch(launchOptions);

            const results = [];
            for (const target of targets) {
                console.log(`Processing target: ${target.url}`);
                const contextOptions = {};
                if (user_agent) contextOptions.userAgent = user_agent;
                if (extra_headers) contextOptions.extraHTTPHeaders = extra_headers;
                
                const context = await browser.newContext(contextOptions);
                const page = await context.newPage();
                try {
                    console.log(`Navigating to ${target.url}...`);
                    await page.goto(target.url, { waitUntil: 'networkidle', timeout: 60000 });
                    
                    const data = await page.evaluate(() => {
                        const text = document.body.innerText;

                        // --- Strategy 1: Find job-card specific links ---
                        // Common job board card selectors: article, li, div with data-job, etc.
                        const cardSelectors = [
                            'article a[href]',
                            '[data-job] a[href]',
                            '[class*="job-item"] a[href]',
                            '[class*="job-card"] a[href]',
                            '[class*="jobCard"] a[href]',
                            '[class*="listing-item"] a[href]',
                            'li[class*="job"] a[href]',
                            '.jobs-list a[href]',
                            '.job-listing a[href]',
                        ];

                        const jobLinkSet = new Set();
                        for (const selector of cardSelectors) {
                            try {
                                document.querySelectorAll(selector).forEach(a => {
                                    const label = a.innerText.trim().replace(/\n+/g, ' ');
                                    if (label.length > 2 && a.href.startsWith('http')) {
                                        jobLinkSet.add(`[${label}](${a.href})`);
                                    }
                                });
                            } catch(e) {}
                        }

                        // --- Strategy 2: All links as a fallback / supplement ---
                        const allLinks = Array.from(document.querySelectorAll('a[href]'))
                            .filter(a => a.innerText.trim().length > 2 && a.href.startsWith('http'))
                            .map(a => `[${a.innerText.trim().replace(/\n+/g, ' ')}](${a.href})`);

                        const allLinkSet = [...new Set(allLinks)];

                        let appendix = '';
                        if (jobLinkSet.size > 0) {
                            appendix += '\n\n--- JOB CARD LINKS (use these for job urls) ---\n' + [...jobLinkSet].join('\n');
                        }
                        appendix += '\n\n--- ALL LINKS ON PAGE ---\n' + allLinkSet.join('\n');

                        const combined = text + appendix;

                        return {
                            title: document.title,
                            content: combined.substring(0, 20000),
                        };
                    });

                    results.push({
                        source_id: target.id,
                        type: target.type,
                        url: target.url,
                        data: data,
                        status: 'success'
                    });
                    console.log(`Successfully scraped ${target.url}`);
                } catch (err) {
                    console.error(`Failed to scrape ${target.url}:`, err.message);
                    results.push({
                        source_id: target.id,
                        type: target.type,
                        url: target.url,
                        error: err.message,
                        status: 'error'
                    });
                } finally {
                    await context.close();
                }
            }

            try {
                console.log(`Sending results back to ${callback_url}...`);
                const response = await axios.post(callback_url, { 
                    results,
                    session_id: session_id
                }, {
                    headers: { 'Authorization': `Bearer ${INTERNAL_TOKEN}` }
                });
                console.log('Callback response:', response.status, response.data);
            } catch (err) {
                console.error('Failed to send results back to Laravel:', err.message);
                if (err.response) console.error('Error response:', err.response.data);
            }

        } catch (launchError) {
            console.error('Browser launch error:', launchError.message);
        } finally {
            if (browser) await browser.close();
            console.log('Browser closed');
        }
    })();
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use((err, req, res, next) => {
    console.error('Global error handler:', err);
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

app.listen(PORT, () => {
    console.log(`Scraper service running on port ${PORT}`);
});
