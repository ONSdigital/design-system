import { setViewport } from '../../tests/helpers/puppeteer';
import { renderComponent, renderTemplate, setTestPage } from '../../tests/helpers/rendering';

const LONG_LABEL = 'standardised-illness-ratios-national-statistics-socio-economic-classification-ew';

describe('layout: breadcrumbs', () => {
    test('preserves chevron spacing between short breadcrumb links', async () => {
        await setViewport(page, { width: 768, height: 568 });
        await setTestPage(
            '/test',
            renderComponent('breadcrumbs', {
                itemsList: [
                    { url: '/', text: 'Home' },
                    { url: '/components', text: 'Components' },
                    { url: '/components/example', text: 'Example' },
                ],
            }),
        );
        const gaps = await page.$$eval('.ons-breadcrumbs__item:not(:last-child)', (items) =>
            items.map((item) => {
                const icon = item.querySelector('.ons-icon');
                return {
                    actual: item.nextElementSibling.querySelector('a').getBoundingClientRect().left - icon.getBoundingClientRect().right,
                    expected: parseFloat(getComputedStyle(icon).marginRight),
                };
            }),
        );
        for (const gap of gaps) {
            expect(gap.actual).toBeCloseTo(gap.expected, 1);
        }
    });

    test.each([
        {
            name: 'final link',
            html: renderTemplate('{% include "components/breadcrumbs/example-breadcrumbs-long-labels.njk" %}'),
            previous: '#breadcrumb-3',
            next: '#breadcrumb-4',
        },
        {
            name: 'intermediate link',
            html: renderComponent('breadcrumbs', {
                itemsList: [
                    { url: '/', text: 'Home' },
                    { url: '/section', text: LONG_LABEL },
                    { url: '/section/parent', text: LONG_LABEL },
                    { url: '/section/parent/child', text: 'Child' },
                ],
            }),
            previous: '#breadcrumb-2',
            next: '#breadcrumb-3',
        },
    ])('uses the space after a wrapped label for the $name', async ({ html, previous, next }) => {
        await setViewport(page, { width: 620, height: 344 });
        await setTestPage('/test', `<div style="padding: 2rem">${html}</div>`);

        const layout = await page.evaluate(
            ({ previous, next }) => {
                const previousItem = document.querySelector(previous);
                const previousText = previousItem.querySelector('a').firstChild;
                const nextText = document.querySelector(`${next} a`).firstChild;
                const range = document.createRange();
                range.selectNodeContents(previousText);
                const previousLines = Array.from(range.getClientRects());
                const previousLastLine = previousLines[previousLines.length - 1];
                range.setStart(nextText, 0);
                range.setEnd(nextText, nextText.textContent.search(/[- ]/));
                const nextFirstWord = range.getBoundingClientRect();
                return {
                    previousFirstTop: previousLines[0].top,
                    previousLastTop: previousLastLine.top,
                    iconRight: previousItem.querySelector('.ons-icon').getBoundingClientRect().right,
                    nextTop: nextFirstWord.top,
                    nextLeft: nextFirstWord.left,
                    nextWordWidth: nextFirstWord.width,
                    listRight: previousItem.parentElement.getBoundingClientRect().right,
                };
            },
            { previous, next },
        );

        expect(layout.previousLastTop).toBeGreaterThan(layout.previousFirstTop);
        expect(layout.listRight - layout.iconRight).toBeGreaterThan(layout.nextWordWidth);
        expect(layout.nextTop).toBe(layout.previousLastTop);
        expect(layout.nextLeft).toBeGreaterThan(layout.iconRight);
    });

    test.each([
        { width: 120, firstWordFits: true },
        { width: 90, firstWordFits: false },
    ])('wraps at word boundaries according to available space: $width px', async ({ width, firstWordFits }) => {
        await setViewport(page, { width: 620, height: 344 });
        await setTestPage(
            '/test',
            renderComponent('breadcrumbs', {
                itemsList: [
                    { url: '/', text: 'Home' },
                    { url: '/census', text: 'Census 2021' },
                ],
            }),
        );
        const layout = await page.$eval(
            '.ons-breadcrumbs__items',
            (list, width) => {
                list.style.width = `${width}px`;
                const firstText = list.querySelector('#breadcrumb-1 a').firstChild;
                const lastText = list.querySelector('#breadcrumb-2 a').firstChild;
                const range = document.createRange();
                range.selectNodeContents(firstText);
                const firstRect = range.getBoundingClientRect();
                range.setStart(lastText, 0);
                range.setEnd(lastText, 'Census'.length);
                const censusRect = range.getBoundingClientRect();
                range.setStart(lastText, 'Census '.length);
                range.setEnd(lastText, lastText.length);
                const yearRect = range.getBoundingClientRect();
                return {
                    firstTop: firstRect.top,
                    iconRight: list.querySelector('#breadcrumb-1 .ons-icon').getBoundingClientRect().right,
                    censusTop: censusRect.top,
                    censusWidth: censusRect.width,
                    censusRight: censusRect.right,
                    yearTop: yearRect.top,
                    yearRight: yearRect.right,
                    listRight: list.getBoundingClientRect().right,
                };
            },
            width,
        );

        expect(layout.listRight - layout.iconRight > layout.censusWidth).toBe(firstWordFits);
        if (firstWordFits) {
            expect(layout.censusTop).toBe(layout.firstTop);
            expect(layout.yearTop).toBeGreaterThan(layout.censusTop);
        } else {
            expect(layout.censusTop).toBeGreaterThan(layout.firstTop);
            expect(layout.yearTop).toBe(layout.censusTop);
        }
        expect(layout.censusRight).toBeLessThanOrEqual(layout.listRight);
        expect(layout.yearRight).toBeLessThanOrEqual(layout.listRight);
    });

    test.each([
        {
            name: 'long-label example',
            html: renderTemplate('{% include "components/breadcrumbs/example-breadcrumbs-long-labels.njk" %}'),
            selector: '#breadcrumb-3',
        },
        {
            name: 'hyphenated labels',
            html: renderComponent('breadcrumbs', {
                itemsList: [
                    { url: '/', text: 'Home' },
                    { url: '/section', text: LONG_LABEL },
                    { url: '/section/parent', text: LONG_LABEL },
                    { url: '/section/parent/child', text: 'Child' },
                ],
            }),
            selector: '#breadcrumb-2, #breadcrumb-3',
        },
    ])('keeps the chevron attached to the final word when wrapping: $name', async ({ html, selector }) => {
        await setViewport(page, { width: 620, height: 344 });
        await setTestPage('/test', `<div style="padding: 2rem">${html}</div>`);

        const layouts = await page.$$eval(selector, (items) =>
            items.map((item) => {
                const link = item.querySelector('a');
                const text = link.firstChild;
                const finalWordStart = Math.max(text.textContent.lastIndexOf('-'), text.textContent.lastIndexOf(' ')) + 1;
                const range = document.createRange();
                range.setStart(text, 0);
                range.setEnd(text, 1);
                const firstLetterRect = range.getBoundingClientRect();
                range.setStart(text, finalWordStart);
                range.setEnd(text, text.length);
                const finalWordRect = range.getBoundingClientRect();
                const finalWordLines = range.getClientRects().length;
                const iconRect = item.querySelector('.ons-icon').getBoundingClientRect();
                return {
                    firstLetterTop: firstLetterRect.top,
                    finalWordTop: finalWordRect.top,
                    finalWordBottom: finalWordRect.bottom,
                    finalWordRight: finalWordRect.right,
                    finalWordLines,
                    iconTop: iconRect.top,
                    iconBottom: iconRect.bottom,
                    iconLeft: iconRect.left,
                    iconRight: iconRect.right,
                    listRight: item.parentElement.getBoundingClientRect().right,
                };
            }),
        );

        for (const layout of layouts) {
            expect(layout.finalWordTop).toBeGreaterThan(layout.firstLetterTop);
            expect(layout.finalWordLines).toBe(1);
            expect(layout.iconTop).toBeGreaterThanOrEqual(layout.finalWordTop);
            expect(layout.iconBottom).toBeLessThanOrEqual(layout.finalWordBottom);
            const gap = layout.iconLeft - layout.finalWordRight;
            expect(gap).toBeGreaterThanOrEqual(2);
            expect(gap).toBeLessThanOrEqual(8);
            expect(layout.iconRight).toBeLessThanOrEqual(layout.listRight);
        }
    });

    test.each([
        { width: 320, single: false },
        { width: 499, single: false },
        { width: 320, single: true },
        { width: 620, single: true },
        { width: 320, single: false, text: 'Components' },
        { width: 620, single: true, text: 'Home' },
    ])('preserves the back link at $width px (single item: $single)', async ({ width, single, text = LONG_LABEL }) => {
        await setViewport(page, { width, height: 568 });
        await setTestPage(
            '/test',
            renderComponent('breadcrumbs', {
                itemsList: [...(single ? [] : [{ url: '/', text: 'Home' }]), { url: '/section', text }],
            }),
        );

        if (!single) {
            expect(await page.$eval('#breadcrumb-1', (item) => getComputedStyle(item).display)).toBe('none');
        }
        const layout = await page.$eval('.ons-breadcrumbs__item:last-child', (item) => {
            const linkRect = item.querySelector('a').getBoundingClientRect();
            const iconRect = item.querySelector('.ons-icon').getBoundingClientRect();
            return {
                iconWidth: iconRect.width,
                iconRight: iconRect.right,
                linkLeft: linkRect.left,
                itemRight: item.getBoundingClientRect().right,
                listRight: item.parentElement.getBoundingClientRect().right,
                itemTop: item.getBoundingClientRect().top,
                listTop: item.parentElement.getBoundingClientRect().top,
                itemHeight: item.getBoundingClientRect().height,
                listHeight: item.parentElement.getBoundingClientRect().height,
                transform: getComputedStyle(item.querySelector('.ons-icon')).transform,
            };
        });

        expect(layout.iconWidth).toBeGreaterThan(0);
        expect(layout.iconRight).toBeLessThanOrEqual(layout.linkLeft);
        expect(layout.itemRight).toBeLessThanOrEqual(layout.listRight);
        expect(layout.itemTop).toBe(layout.listTop);
        expect(layout.itemHeight).toBe(layout.listHeight);
        expect(layout.transform).toBe('matrix(-1, 0, 0, -1, 0, 0)');
    });
});
