const cheerio = require('cheerio');
const fs = require('node:fs');
const { chromium } = require('playwright');

const CONFIG = {
    startUrl: 'https://www.kicker.de/bundesliga/spieltag/2025-26/1',
    output: 'BL2025-26_liveticker.json',
    delayMs: 1500,
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const clean = (text = '') => text.replace(/\s+/g, ' ').trim();

function firstText($, selectors) {
    for (const selector of selectors) {
        const value = clean($(selector).first().text());
        if (value) return value;
    }
    return '';
}

function nthText($, selectors, index = 0) {
    for (const selector of selectors) {
        const value = clean($(selector).eq(index).text());
        if (value) return value;
    }
    return '';
}

function getLivetickerUrls($) {
    const urls = new Set();

    $('a[href]').each((_, el) => {
        const href = $(el).attr('href');
        const label = clean($(el).text());

        if (!href) return;

        if (/analyse/i.test(label) || /\/analyse\/?$/i.test(href) || /\/ticker\/?$/i.test(href)) {
            const fullUrl = new URL(href, 'https://www.kicker.de')
                .href.replace(/\/analyse\/?$/i, '/ticker');
            urls.add(fullUrl);
        }
    });

    return [...urls];
}

function extractKickoff($) {
    const fullText = clean($('body').text());

    if (!match) {
        return { date: '', kickoff: '' };
    }

    const [, day, month, year, time] = match;
    return {
        kickoff: time,
    };
}

function getTickerEntries($) {
    const entries = [];
    const seen = new Set();

    // Moderner Kicker-Liveticker (Fallback auf alte Klassen aus dem Perl-Skript)
    const entrySelectors = [
        '.kick__liveticker__entry',
        '.kick__ticker__item',
        '[class*="liveticker"] [class*="entry"]',
        '[class*="ticker"] li',
        'td.lttdspinfo',
    ];

    const timeSelectors = [
        '.kick__liveticker__time',
        '.kick__ticker__time',
        '[class*="liveticker"] [class*="time"]',
        '[class*="ticker"] [class*="time"]',
        '.ltspst',
    ];

    const textSelectors = [
        '.kick__liveticker__text',
        '.kick__ticker__text',
        '[class*="liveticker"] [class*="text"]',
        '[class*="ticker"] p',
        '.ltereigkurz',
    ];

    let $items = $();
    for (const sel of entrySelectors) {
        const found = $(sel);
        if (found.length > 0) {
            $items = found;
            break;
        }
    }

    $items.each((_, el) => {
        const $el = $(el);

        let time = firstText($el, timeSelectors).replace(/\s*Uhr$/i, '');
        if (!time) {
            const raw = clean($el.text());
            const m = raw.match(/\b(\d{1,2}(?:\+\d{1,2})?\.?\s*Min\.|\d{1,2}:\d{2})\b/);
            if (m) time = clean(m[1]);
        }

        let text = firstText($el, textSelectors);
        if (!text) {
            // Kopie ohne Zeitstempel-Elemente erzeugen
            const $clone = $el.clone();
            $clone.find(timeSelectors.join(', ')).remove();
            text = clean($clone.text());
        }

        if (!text) return;

        const key = `${time}|${text}`;
        if (seen.has(key)) return;
        seen.add(key);

        entries.push({ time, text });
    });

    return entries;
}

function extractLiveticker($, url) {
    const team1 = nthText($, ['.kick__v100-gameCell__team__name', '.team1'], 0);
    const team2 = nthText($, ['.kick__v100-gameCell__team__name', '.team2'], 1);

    const homeGoal = nthText($, ['.kick__v100-scoreBoard__scoreHolder__score', '.boardH'], 0);
    const awayGoal = nthText($, ['.kick__v100-scoreBoard__scoreHolder__score', '.boardA'], 1);

    const { date, kickoff } = extractKickoff($);

    return {
        url,
        title: firstText($, ['title']),
        team1,
        team2,
        date,
        kickoff,
        result: homeGoal && awayGoal ? `${homeGoal}:${awayGoal}` : '',
        entries: getTickerEntries($),
    };
}

async function acceptCookies(page) {
    await page.waitForTimeout(3000);

    const consentLink = page.locator(
        'a.kick__btn-primary:has-text("Zustimmen")'
    );

    if (await consentLink.count() > 0) {
        await consentLink.click({ timeout: 5000 });
        console.log('Cookies akzeptiert.');
        await page.waitForTimeout(1500);
    } else {
        console.log('Kein Cookie-Popup gefunden.');
    }
}

async function main() {
    const browser = await chromium.launch({ headless: false });
    const page = await browser.newPage();

    const response = await page.goto(
        CONFIG.startUrl,
        { waitUntil: 'domcontentloaded', timeout: 30000 }
    );

    console.log('Status:', response?.status());
    await acceptCookies(page);

    const overviewHtml = await page.content();
    const $overview = cheerio.load(overviewHtml);
    const urls = getLivetickerUrls($overview);

    console.log(`${urls.length} Liveticker-URLs gefunden.`);

    const matches = [];

    for (const url of urls) {
        console.log(`Lade: ${url}`);
        try {
            await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
            await page.waitForTimeout(1000);

            const matchHtml = await page.content();
            const $match = cheerio.load(matchHtml);
            matches.push(extractLiveticker($match, url));
        } catch (err) {
            console.error(`Fehler bei ${url}: ${err.message}`);
        }

        await sleep(CONFIG.delayMs);
    }

    await fs.promises.writeFile(
        CONFIG.output,
        JSON.stringify(matches, null, 2),
        'utf8'
    );

    console.log(`${matches.length} Einträge in ${CONFIG.output} gespeichert.`);
    await browser.close();
}

main().catch(console.error);