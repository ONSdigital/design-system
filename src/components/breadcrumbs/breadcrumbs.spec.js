import { setViewport } from '../../tests/helpers/puppeteer';
import { renderComponent, renderTemplate, setTestPage } from '../../tests/helpers/rendering';

const LONG_LABEL = 'standardised-illness-ratios-national-statistics-socio-economic-classification-ew';

const LONG_ITEMS = [
    { url: '/', text: 'Home' },
    { url: '/section', text: LONG_LABEL },
    { url: '/section/parent', text: LONG_LABEL },
    { url: '/section/parent/child', text: 'Child' },
];

const LONG_EXAMPLE = renderTemplate('{% include "components/breadcrumbs/example-breadcrumbs-long-labels.njk" %}');

async function loadBreadcrumbs(html, width = 620) {
    await setViewport(page, { width, height: 344 });
    await setTestPage('/test', `<div style="padding: 2rem">${html}</div>`);
}

describe('layout: breadcrumbs', () => {
    test.each([
        { width: 1920, single: false },
        { width: 768, single: false },
        { width: 375, single: false },
        { width: 768, single: true },
    ])('preserves single-line breadcrumb and hero positioning at $width px (single item: $single)', async ({ width, single }) => {
        await loadBreadcrumbs(
            renderComponent('breadcrumbs', {
                variant: 'pale-blue',
                itemsList: [...(single ? [] : [{ url: '/', text: 'Home' }]), { url: '/components', text: 'Components' }],
            }) +
                renderComponent('hero', {
                    title: 'Design and build digital services for the ONS',
                    text: 'Everything you need to make accessible, consistent digital products',
                    button: { url: '#0', text: 'Get started' },
                }),
            width,
        );

        const measure = () =>
            page.$eval('.ons-breadcrumbs', (nav) => {
                const textTops = [...nav.querySelectorAll('a')]
                    .filter((link) => link.getClientRects().length)
                    .map((link) => {
                        const range = document.createRange();
                        range.selectNodeContents(link);
                        return range.getBoundingClientRect().top;
                    });
                const iconTops = [...nav.querySelectorAll('.ons-icon')]
                    .filter((icon) => icon.getClientRects().length)
                    .map((icon) => icon.getBoundingClientRect().top);
                const hero = document.querySelector('.ons-hero').getBoundingClientRect();
                const title = document.querySelector('.ons-hero__title').getBoundingClientRect();
                return [...textTops, ...iconTops, nav.getBoundingClientRect().height, hero.top, hero.bottom, title.top];
            });

        const actual = await measure();
        await page.addStyleTag({
            content: `
                .ons-breadcrumbs__items { margin: 0; }
                .ons-breadcrumbs__item { line-height: 1.25rem; }
                .ons-breadcrumbs__item:last-child .ons-icon { top: 0.35em; }
            `,
        });
        const original = await measure();

        expect(actual).toHaveLength(original.length);
        actual.forEach((position, index) => expect(position).toBeCloseTo(original[index], 2));
    });

    test.each([16, 32])('leaves space for focus highlights between wrapped rows at a %i px root font size', async (fontSize) => {
        await loadBreadcrumbs(LONG_EXAMPLE, 620 * (fontSize / 16));
        await page.$eval('html', (html, fontSize) => (html.style.fontSize = `${fontSize}px`), fontSize);
        await page.focus('#breadcrumb-3 a');

        const rows = await page.$$eval('.ons-breadcrumbs__link', (links) => {
            const rects = links.flatMap((link) => Array.from(link.getClientRects(), (rect) => ({ top: rect.top, bottom: rect.bottom })));
            return rects
                .filter((rect, index) => rects.findIndex((other) => other.top === rect.top) === index)
                .sort((a, b) => a.top - b.top);
        });

        expect(await page.$eval('#breadcrumb-3 a', (link) => getComputedStyle(link).boxShadow)).not.toBe('none');
        expect(rows.length).toBeGreaterThan(1);
        for (let index = 1; index < rows.length; index++) {
            // The shared focus highlight extends 4px below and 2px above each fragment.
            expect(rows[index].top - rows[index - 1].bottom).toBeGreaterThan(6);
        }
    });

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
            name: 'long-label example',
            html: LONG_EXAMPLE,
            previous: '#breadcrumb-3',
            next: '#breadcrumb-4',
        },
        {
            name: 'hyphenated labels',
            html: renderComponent('breadcrumbs', { itemsList: LONG_ITEMS }),
            previous: '#breadcrumb-2',
            next: '#breadcrumb-3',
        },
    ])('keeps the chevron with the wrapped final word and leaves room for the next link: $name', async ({ html, previous, next }) => {
        await loadBreadcrumbs(html);

        const layout = await page.evaluate(
            ({ previous, next }) => {
                const previousItem = document.querySelector(previous);
                const previousText = previousItem.querySelector('a').firstChild;
                const nextText = document.querySelector(`${next} a`).firstChild;
                const finalWordStart = Math.max(previousText.textContent.lastIndexOf('-'), previousText.textContent.lastIndexOf(' ')) + 1;
                const range = document.createRange();

                range.setStart(previousText, 0);
                range.setEnd(previousText, 1);
                const firstLetterRect = range.getBoundingClientRect();

                range.setStart(previousText, finalWordStart);
                range.setEnd(previousText, previousText.length);
                const finalWordRect = range.getBoundingClientRect();
                const finalWordLines = range.getClientRects().length;

                range.setStart(nextText, 0);
                range.setEnd(nextText, nextText.textContent.search(/[- ]/));
                const nextFirstWord = range.getBoundingClientRect();

                const icon = previousItem.querySelector('.ons-icon');
                const iconRect = icon.getBoundingClientRect();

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
                    iconMarginRight: parseFloat(getComputedStyle(icon).marginRight),
                    nextTop: nextFirstWord.top,
                    nextLeft: nextFirstWord.left,
                    nextWordWidth: nextFirstWord.width,
                    listRight: previousItem.parentElement.getBoundingClientRect().right,
                };
            },
            { previous, next },
        );

        expect(layout.finalWordTop).toBeGreaterThan(layout.firstLetterTop);
        expect(layout.finalWordLines).toBe(1);
        expect(layout.iconTop).toBeGreaterThanOrEqual(layout.finalWordTop);
        expect(layout.iconBottom).toBeLessThanOrEqual(layout.finalWordBottom);
        expect(layout.iconLeft - layout.finalWordRight).toBeCloseTo(layout.iconMarginRight, 1);
        expect(layout.iconRight).toBeLessThanOrEqual(layout.listRight);
        expect(layout.listRight - layout.iconRight).toBeGreaterThan(layout.nextWordWidth);
        expect(layout.nextTop).toBe(layout.finalWordTop);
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
                    yearTop: yearRect.top,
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
    });

    test.each([
        { width: 499, single: false },
        { width: 620, single: true },
        { width: 320, single: false, text: 'Components' },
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
            const range = document.createRange();
            range.setStart(item.querySelector('a').firstChild, 0);
            range.setEnd(item.querySelector('a').firstChild, 1);
            const firstLetterRect = range.getBoundingClientRect();
            return {
                iconWidth: iconRect.width,
                iconRight: iconRect.right,
                iconCentre: (iconRect.top + iconRect.bottom) / 2,
                firstLetterCentre: (firstLetterRect.top + firstLetterRect.bottom) / 2,
                linkLeft: linkRect.left,
                itemRight: item.getBoundingClientRect().right,
                listRight: item.parentElement.getBoundingClientRect().right,
                itemTop: item.getBoundingClientRect().top,
                listTop: item.parentElement.getBoundingClientRect().top,
                itemHeight: item.getBoundingClientRect().height,
                listHeight: item.parentElement.getBoundingClientRect().height,
            };
        });

        expect(layout.iconWidth).toBeGreaterThan(0);
        expect(layout.iconRight).toBeLessThanOrEqual(layout.linkLeft);
        expect(Math.abs(layout.iconCentre - layout.firstLetterCentre)).toBeLessThan(1);
        expect(layout.itemRight).toBeLessThanOrEqual(layout.listRight);
        expect(layout.itemTop).toBe(layout.listTop);
        expect(layout.itemHeight).toBe(layout.listHeight);
    });
});
