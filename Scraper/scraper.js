const cheerio = require('cheerio');

const fs = require('node:fs');

const {chromium} = require('playwright');


const CONFIG = {

    startUrl: 'https://www.kicker.de/bundesliga/spieltag/2025-26/1',

    output: 'BL2025-26.json',

    delayMs: 1500,

}


const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));


const clean = (text = '') => text.replace(/\s+/g, ' ').trim();


function firstText($, selectors) {

    for (const selector of selectors) {

        const value = clean($(selector).first().text());

        if (value) return value;

    }

    return '';

}


function getMatchUrls($) {

    const urls = new Set();


    $('a[href]').each((_, el) => {

        const href = $(el).attr('href');

        const label = clean($(el).text());


        if (href && /analyse/i.test(label)) {

            urls.add(new URL(href, 'https://www.kicker.de').href);

        }

    });


    return [...urls];

}


function getParagraphs($) {
    const container = $('.kick__article__body').first();
    if (!container.length) return [];

    const paragraphs = new Set();
    container.find('p').each((_, el) => {
        const $el = $(el);

        // Bildunterschriften ausschließen (z. B. <p> direkt nach <picture> oder in Bild-Containern)
        if (
            $el.prev('picture').length > 0 ||
            $el.closest('figure, [class*="image"], [class*="media"], [class*="photo"]').length > 0
        ) {
            return;
        }

        const value = clean($el.text());
        if (value) paragraphs.add(value);
    });

    return [...paragraphs];
}


function nthText($, selectors, index = 0) {
    for (const selector of selectors) {
        const value = clean($(selector).eq(index).text());
        if (value) return value;
    }
    return '';
}

function extractMatch($, url) {
    const teamSelectors = ['.kick__v100-gameCell__team__name'];
    const scoreSelectors = ['.kick__v100-scoreBoard__scoreHolder__score'];

    const team1 = nthText($, teamSelectors, 0);
    const team2 = nthText($, teamSelectors, 1);
    const homeGoal = nthText($, scoreSelectors, 0);
    const awayGoal = nthText($, scoreSelectors, 1);

    return {
        url,
        title: firstText($, ['title']),
        team1,
        team2,
        result: homeGoal && awayGoal ? `${homeGoal}:${awayGoal}` : '',
        topline: firstText($, ['.kick__article__header-subline']),
        head: firstText($, ['.article-headline', 'h2 + h1', 'article h1', 'h1']),
        paragraphs: getParagraphs($),
    };
}


async function acceptCookies(page) {


    await page.waitForTimeout(3000);


    const consentLink = page.locator(
        'a.kick__btn-primary:has-text("Zustimmen")'
    );


    if (await consentLink.count() > 0) {

        await consentLink.click({timeout: 5000});

        console.log('Cookies akzeptiert.');


        await page.waitForTimeout(1500);

    } else {

        console.log('Kein Cookie-Popup gefunden.');

    }

}


async function main() {

    const browser = await chromium.launch({headless: false});

    const page = await browser.newPage();


    const response = await page.goto(
        CONFIG.startUrl,

        {waitUntil: 'domcontentloaded', timeout: 30000}
    );


    console.log('Status:', response?.status());

    await acceptCookies(page);


    const overviewHtml = await page.content();

    const $overview = cheerio.load(overviewHtml);

    const urls = getMatchUrls($overview);


    console.log(`${urls.length} Match-URLs gefunden.`);


    const matches = [];


    for (const url of urls) {

        console.log(`Lade: ${url}`);

        try {

            await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 30000});

            await page.waitForTimeout(1000);


            const matchHtml = await page.content();

            const $match = cheerio.load(matchHtml);

            matches.push(extractMatch($match, url));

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