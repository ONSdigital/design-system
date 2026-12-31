import { setViewport } from '../../tests/helpers/puppeteer';
import { gotoTestPath, renderComponent, setTestPage } from '../../tests/helpers/rendering';
import { EXAMPLE_CARD, EXAMPLE_CARD_FEATURE_VARIANT, EXAMPLE_CARD_FULL_EXAMPLE } from './_test_examples';

function renderHeadlineSet(cards, figureAlignment, rounded = false) {
    const classes = [
        'ons-grid',
        'ons-grid-flex-gap',
        'ons-card-set--headline-figures',
        ...(figureAlignment === 'bottom' ? ['ons-card-set--figure-bottom'] : []),
        ...(rounded ? ['ons-card-set--rounded'] : []),
    ];

    return `<div class="${classes.join(' ')}">
        ${cards.map((card) => `<div class="ons-grid__col ons-grid__col--flex-col">${card}</div>`).join('')}
    </div>`;
}

function renderCardSet(wide, figureAlignment, withList = true, rounded = false, useParent = false, count = 5) {
    const cards = Array.from({ length: count }, (_, index) => ({
        ...EXAMPLE_CARD_FEATURE_VARIANT,
        title: {
            text: index === 1 ? 'A longer headline that wraps across multiple lines' : `Headline ${index + 1}`,
            subtitle: 'England and Wales',
            ...(index === 0 ? { url: '#headline-1' } : {}),
        },
        body: {
            figure: index === 1 ? '6.15 Million households in England' : '581,363',
            text: index === 1 ? 'Supporting text that also wraps across several lines in narrower cards' : 'In 2023, up 0.7% from 2022',
            ...(index === 1 && withList ? { itemsList: [{ text: 'Additional supporting information' }] } : {}),
        },
    }));

    return `<div class="ons-container${wide ? ' ons-container--wide' : ''}">
        ${
            useParent
                ? renderComponent('card/headline-figures', { cards, bottomAligned: figureAlignment === 'bottom', rounded })
                : renderHeadlineSet(
                      cards.map((card) => renderComponent('card', card)),
                      figureAlignment,
                      rounded,
                  )
        }
    </div>`;
}

async function cardState() {
    return page.$eval('.ons-card', (card) => {
        const style = getComputedStyle(card);
        const linkStyle = getComputedStyle(card.querySelector('.ons-card__link'));
        const rect = card.getBoundingClientRect();
        return {
            background: style.backgroundColor,
            shadow: style.boxShadow,
            outline: style.outlineColor,
            outlineStyle: style.outlineStyle,
            outlineWidth: style.outlineWidth,
            bounds: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            color: linkStyle.color,
            underline: linkStyle.textDecorationLine,
            underlineColor: linkStyle.textDecorationColor,
            radius: [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius],
        };
    });
}

describe('Headline figure cards', () => {
    afterEach(async () => {
        await jestPuppeteer.resetPage();
    });

    it.each([
        [false, false],
        [false, true],
        [true, false],
        [true, true],
    ])('uses complete rows at container-width transitions (wide: %s, parent macro: %s)', async (wide, useParent) => {
        await setViewport(page, { width: 1800, height: 1100 });
        await setTestPage('/test', [1, 2, 3, 4].map((count) => renderCardSet(wide, undefined, true, false, useParent, count)).join(''));
        await page.evaluate(() => document.fonts.ready);

        for (const width of [280, 647, 648, 649, 819, 820, 821, 991, 992, 993, 1335, 1336, 1337]) {
            const layouts = await page.$$eval(
                '.ons-container',
                (containers, width) =>
                    containers.map((container) => {
                        container.style.maxWidth = 'none';
                        container.style.width = `${width}px`;
                        container.style.padding = '0';
                        const set = container.querySelector('.ons-card-set--headline-figures');
                        const cards = Array.from(set.querySelectorAll(':scope > .ons-grid__col > .ons-card'));
                        const rows = [];
                        for (const card of cards) {
                            const rect = card.getBoundingClientRect();
                            const figure = card.querySelector('.ons-card__figure').getBoundingClientRect();
                            let row = rows.find((row) => Math.abs(row.top - rect.top) < 1);
                            if (!row) {
                                row = { top: rect.top, cards: [] };
                                rows.push(row);
                            }
                            row.cards.push({
                                left: rect.left,
                                right: rect.right,
                                width: rect.width,
                                bottom: rect.bottom,
                                figureTop: figure.top,
                            });
                        }
                        return {
                            rows,
                            overflows: set.scrollWidth > set.clientWidth,
                        };
                    }),
                width,
            );

            const columns = [1, width >= 648 ? 2 : 1, width >= 819.2 ? 3 : 1, width >= 1336 ? 4 : width >= 648 ? 2 : 1];
            layouts.forEach(({ rows, overflows }, index) => {
                expect(rows.map((row) => row.cards.length)).toEqual(Array((index + 1) / columns[index]).fill(columns[index]));
                expect({ width, count: index + 1, overflows }).toEqual({ width, count: index + 1, overflows: false });
                for (const row of rows) {
                    row.cards.forEach((card, cardIndex) => {
                        expect(Math.abs(card.width - row.cards[0].width)).toBeLessThan(1);
                        expect(Math.abs(card.bottom - row.cards[0].bottom)).toBeLessThan(1);
                        expect(Math.abs(card.figureTop - row.cards[0].figureTop)).toBeLessThan(1);
                        if (row.cards.length > 1) {
                            expect(card.width).toBeGreaterThanOrEqual(index === 2 ? 246.4 : 304);
                        }
                        if (cardIndex > 0) {
                            expect(Math.abs(card.left - row.cards[cardIndex - 1].right - (wide ? 40 : 32))).toBeLessThan(1);
                        }
                    });
                }
            });
        }
    });

    it.each([
        [false, 375, [1, 1, 1], [1, 1, 1, 1]],
        [false, 700, [1, 1, 1], [2, 2]],
        [false, 979, [1, 1, 1], [2, 2]],
        [false, 980, [3], [2, 2]],
        [false, 981, [3], [2, 2]],
        [true, 979, [1, 1, 1], [2, 2]],
        [true, 980, [3], [2, 2]],
        [true, 981, [3], [2, 2]],
        [false, 1200, [3], [2, 2]],
        [true, 1600, [3], [2, 2]],
    ])('avoids orphan tiles in page containers (wide: %s, viewport: %i)', async (wide, width, threeRows, fourRows) => {
        await setViewport(page, { width, height: 1100 });
        await setTestPage('/test', [2, 3, 4].map((count) => renderCardSet(wide, undefined, true, false, false, count)).join(''));
        const rows = await page.$$eval('.ons-card-set--headline-figures', (sets) =>
            sets.map((set) => {
                const rows = [];
                for (const card of set.querySelectorAll(':scope > .ons-grid__col > .ons-card')) {
                    const top = card.getBoundingClientRect().top;
                    const row = rows.find((row) => Math.abs(row.top - top) < 1);
                    if (row) {
                        row.count++;
                    } else {
                        rows.push({ top, count: 1 });
                    }
                }
                return rows.map((row) => row.count);
            }),
        );

        expect(rows).toEqual([width === 375 ? [1, 1] : [2], threeRows, fourRows]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    it.each([
        [2, 684, 16, true],
        [4, 696, 16, false],
        [2, 740, 32, true],
    ])('keeps a gap in a %i-tile set at a %ipx viewport', async (count, width, gap, useParent) => {
        await setViewport(page, { width, height: 509 });
        await setTestPage('/test', renderCardSet(true, 'bottom', true, true, useParent, count));

        const tiles = await page.$$eval('.ons-card', (cards) =>
            cards.map((card) => {
                const { left, right, top, bottom } = card.getBoundingClientRect();
                return { left, right, top, bottom };
            }),
        );

        expect(tiles).toHaveLength(count);
        for (let index = 0; index < count; index += 2) {
            const [left, right] = tiles.slice(index, index + 2);
            expect(right.top).toBeCloseTo(left.top);
            expect(right.left - left.right).toBeCloseTo(gap);
            if (index > 0) {
                expect(left.top - tiles[index - 2].bottom).toBeCloseTo(gap);
            }
        }
    });

    it.each([
        [979, 1],
        [980, 3],
        [981, 3],
    ])('shows the long-content example with %i viewport width and %i columns', async (width, columns) => {
        await setViewport(page, { width, height: 1100 });
        await gotoTestPath('/components/card/example-card-set-with-headline-figures-long-content');
        await page.evaluate(() => document.fonts.ready);
        const tops = await page.$$eval('.ons-card', (cards) => cards.map((card) => card.getBoundingClientRect().top));
        expect(tops.filter((top) => Math.abs(top - tops[0]) < 1)).toHaveLength(columns);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    it('uses four columns in a sufficiently wide full-width container', async () => {
        await setViewport(page, { width: 1600, height: 1100 });
        await setTestPage('/test', renderCardSet(false, undefined, true, false, true, 4));
        await page.$eval('.ons-container', (container) => container.classList.add('ons-container--full-width'));

        const layout = await page.$$eval('.ons-card', (cards) =>
            cards.map((card) => {
                const { top, width } = card.getBoundingClientRect();
                return { top, width };
            }),
        );
        expect(layout).toHaveLength(4);
        for (const card of layout) {
            expect(card.top).toBe(layout[0].top);
            expect(card.width).toBeGreaterThanOrEqual(304);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    it('uses the nested set width rather than the outer set width', async () => {
        await setViewport(page, { width: 1200, height: 1100 });
        await setTestPage('/test', renderCardSet(false, undefined, true, false, false, 2));
        const card = renderComponent('card', EXAMPLE_CARD_FEATURE_VARIANT);
        await page.$eval(
            '.ons-card__content',
            (content, innerSet) => content.insertAdjacentHTML('beforeend', innerSet),
            renderHeadlineSet([card, card, card]),
        );

        const layouts = await page.$$eval('.ons-card-set--headline-figures', (sets) =>
            sets.map((set) =>
                Array.from(set.querySelectorAll(':scope > .ons-grid__col > .ons-card'), (card) => card.getBoundingClientRect().top),
            ),
        );
        expect(new Set(layouts[0]).size).toBe(1);
        expect(new Set(layouts[1]).size).toBe(3);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    it.each([
        [false, false, 1200],
        [false, true, 1200],
        [true, false, 1200],
        [true, true, 1200],
        [false, false, 375],
        [false, true, 375],
        [true, false, 375],
        [true, true, 375],
    ])('matches parent and manual layouts (bottom aligned: %s, rounded: %s, width: %i)', async (bottomAligned, rounded, width) => {
        await setViewport(page, { width, height: 1100 });
        const layouts = [];
        for (const useParent of [false, true]) {
            await setTestPage('/test', renderCardSet(false, bottomAligned ? 'bottom' : undefined, true, rounded, useParent));
            await page.evaluate(() => document.fonts.ready);
            layouts.push(
                await page.$$eval('.ons-card', (cards) =>
                    cards.map((card) => {
                        const rect = card.getBoundingClientRect();
                        const figure = card.querySelector('.ons-card__figure').getBoundingClientRect();
                        const body = card.querySelector('.ons-card__body').getBoundingClientRect();
                        return {
                            left: rect.left,
                            top: rect.top,
                            width: rect.width,
                            height: rect.height,
                            figureTop: figure.top,
                            bodyBottom: body.bottom,
                            alignment: getComputedStyle(card.querySelector('.ons-card__content')).alignSelf,
                            radius: getComputedStyle(card).borderRadius,
                            links: card.querySelectorAll('a').length,
                        };
                    }),
                ),
            );
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        }
        expect(layouts[0]).toHaveLength(5);
        expect(layouts[1]).toEqual(layouts[0]);
    });

    it.each([
        [false, undefined, 1200],
        [true, undefined, 1600],
        [false, 'bottom', 1200],
        [true, 'bottom', 1600],
        [false, undefined, 1000],
        [true, 'bottom', 1000],
        [false, undefined, 800],
        [true, 'bottom', 375],
    ])('preserves gutters and figure alignment (wide: %s, alignment: %s, width: %i)', async (wide, alignment, width) => {
        await setViewport(page, { width, height: 1100 });
        await setTestPage('/test', renderCardSet(wide, alignment));

        const layout = await page.$$eval('.ons-card', (cards) =>
            cards.map((card) => {
                const rect = card.getBoundingClientRect();
                const figure = card.querySelector('.ons-card__figure').getBoundingClientRect();
                const body = card.querySelector('.ons-card__body').getBoundingClientRect();
                const title = card.querySelector('.ons-card__title').getBoundingClientRect();
                const subtitle = card.querySelector('.ons-card__subtitle').getBoundingClientRect();
                const list = card.querySelector('.ons-card__content > ul')?.getBoundingClientRect();
                const content = card.querySelector('.ons-card__content').getBoundingClientRect();
                return {
                    left: rect.left,
                    right: rect.right,
                    top: rect.top,
                    bottom: rect.bottom,
                    figureTop: figure.top,
                    figureBottom: figure.bottom,
                    bodyTop: body.top,
                    bodyBottom: body.bottom,
                    contentBottom: content.bottom,
                    listTop: list?.top,
                    listBottom: list?.bottom,
                    subtitleGap: subtitle.top - title.bottom,
                    linked: card.classList.contains('ons-card--linked'),
                    gutter: parseFloat(getComputedStyle(card.closest('.ons-card-set--headline-figures')).columnGap),
                };
            }),
        );
        const firstRow = layout.filter((card) => Math.abs(card.top - layout[0].top) < 1);
        const secondRow = layout[firstRow.length];
        const verticalGap = secondRow.top - layout[0].bottom;

        for (const card of layout) {
            expect(Math.abs(card.bodyTop - card.figureBottom - 8)).toBeLessThan(1);
            expect(Math.abs(card.subtitleGap - (card.linked ? 8 : 0))).toBeLessThan(1);
            if (card.listTop !== undefined) {
                expect(Math.abs(card.listTop - card.bodyBottom - 8)).toBeLessThan(1);
                expect(card.listBottom).toBeLessThanOrEqual(card.bottom);
            }
        }

        if (width >= 980) {
            expect(firstRow.length).toBeGreaterThan(1);
            const horizontalGap = firstRow[1].left - firstRow[0].right;
            expect(Math.abs(verticalGap - horizontalGap)).toBeLessThan(1);
            expect(Math.abs(horizontalGap - layout[0].gutter)).toBeLessThan(1);
        } else {
            expect(firstRow).toHaveLength(1);
            expect(Math.abs(verticalGap - Math.max(16, layout[0].gutter))).toBeLessThan(1);
        }

        for (const card of firstRow) {
            expect(Math.abs(card.bottom - firstRow[0].bottom)).toBeLessThan(1);
            const edge = alignment === 'bottom' ? 'contentBottom' : 'figureTop';
            expect(Math.abs(card[edge] - firstRow[0][edge])).toBeLessThan(1);
        }
    });

    it('bottom-aligns supporting text rather than figure bottoms when text wraps', async () => {
        await setViewport(page, { width: 1200, height: 1100 });
        await setTestPage('/test', renderCardSet(false, 'bottom', false));

        const layout = await page.$$eval('.ons-card', (cards) =>
            cards.slice(0, 3).map((card) => {
                const figure = card.querySelector('.ons-card__figure').getBoundingClientRect();
                const body = card.querySelector('.ons-card__body').getBoundingClientRect();
                return { figureBottom: figure.bottom, bodyBottom: body.bottom, bodyHeight: body.height };
            }),
        );

        expect(layout[1].bodyHeight).toBeGreaterThan(layout[0].bodyHeight);
        for (const card of layout) {
            expect(Math.abs(card.bodyBottom - layout[0].bodyBottom)).toBeLessThan(1);
        }
        expect(layout[0].figureBottom - layout[1].figureBottom).toBeGreaterThan(1);
    });

    describe('headline examples', () => {
        it('lists the headline examples', async () => {
            await gotoTestPath('/components/card');

            const examples = await page.$$eval('a[href*="headline-figures"]', (links) =>
                links.map((link) => link.getAttribute('href')).sort(),
            );

            expect(examples).toEqual([
                '/components/card/example-card-set-with-headline-figures-bottom-aligned-rounded.html',
                '/components/card/example-card-set-with-headline-figures-long-content.html',
                '/components/card/example-card-set-with-headline-figures.html',
            ]);
        });

        it.each([
            ['', 375, 343, 16, 1],
            ['-long-content', 375, 343, 16, 1],
            ['-bottom-aligned-rounded', 375, 343, 16, 1],
            ['', 979, 915, 32, 1],
            ['-long-content', 979, 915, 32, 1],
            ['-bottom-aligned-rounded', 979, 915, 32, 1],
            ['', 980, 884, 48, 3],
            ['-long-content', 980, 884, 48, 3],
            ['-bottom-aligned-rounded', 980, 884, 48, 3],
        ])('uses page gutters for the %s example at width %i', async (suffix, width, expectedWidth, expectedLeft, columns) => {
            await setViewport(page, { width, height: 1100 });
            await gotoTestPath(`/components/card/example-card-set-with-headline-figures${suffix}`);
            await page.evaluate(() => document.fonts.ready);

            const layout = await page.$eval('.ons-card-set--headline-figures', (set) => {
                const rect = set.getBoundingClientRect();
                const cards = Array.from(set.querySelectorAll(':scope > .ons-grid__col > .ons-card'));
                return {
                    width: rect.width,
                    left: rect.left,
                    top: rect.top,
                    paddedPreview: set.closest('.ons-u-p-xl') !== null,
                    hasPageHeaderOrTitle: document.querySelector('header, h1') !== null,
                    cardCount: cards.length,
                    firstRow: cards.filter((card) => Math.abs(card.getBoundingClientRect().top - rect.top) < 1).length,
                    overflows: document.documentElement.scrollWidth > window.innerWidth,
                };
            });

            expect(layout).toEqual({
                width: expectedWidth,
                left: expectedLeft,
                top: 32,
                paddedPreview: false,
                hasPageHeaderOrTitle: false,
                cardCount: 3,
                firstRow: columns,
                overflows: false,
            });
        });

        it.each([
            [true, 1920, 3],
            [false, 1600, 3],
            [true, 1600, 3],
            [false, 1000, 3],
            [true, 1000, 3],
            [false, 768, 1],
            [true, 768, 1],
            [false, 375, 1],
            [true, 375, 1],
        ])('demonstrates default alignment and content wrapping (long content: %s, width: %i)', async (longContent, width, columns) => {
            await setViewport(page, { width, height: 1100 });
            await gotoTestPath(`/components/card/example-card-set-with-headline-figures${longContent ? '-long-content' : ''}`);
            await page.evaluate(() => document.fonts.ready);

            const layout = await page.$$eval('.ons-card', (cards) =>
                cards.map((card) => {
                    const rect = card.getBoundingClientRect();
                    const figure = card.querySelector('.ons-card__figure');
                    const title = card.querySelector('.ons-card__title');
                    const body = card.querySelector('.ons-card__body');
                    return {
                        top: rect.top,
                        figureTop: figure.getBoundingClientRect().top,
                        figureLines: figure.getBoundingClientRect().height / parseFloat(getComputedStyle(figure).lineHeight),
                        titleLines: title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight),
                        bodyLines: body.getBoundingClientRect().height / parseFloat(getComputedStyle(body).lineHeight),
                        bodyTop: body.getBoundingClientRect().top,
                        gap: body.getBoundingClientRect().top - figure.getBoundingClientRect().bottom,
                        alignment: getComputedStyle(card.querySelector('.ons-card__content')).alignSelf,
                        radius: getComputedStyle(card).borderRadius,
                    };
                }),
            );

            expect(layout).toHaveLength(3);
            for (const card of layout) {
                expect(card.alignment).toBe('start');
                expect(card.radius).toBe('0px');
                expect(Math.abs(card.gap - 8)).toBeLessThan(1);
            }
            if (longContent && width !== 768) {
                expect(layout.some((card) => card.figureLines > 1.5)).toBe(true);
                expect(layout.some((card) => card.titleLines > 1.5)).toBe(true);
                expect(layout.some((card) => card.bodyLines > 1.5)).toBe(true);
            } else {
                expect(layout.every((card) => Math.abs(card.figureLines - 1) < 0.1)).toBe(true);
            }
            if (longContent && width >= 1600) {
                expect(layout[2].titleLines).toBeCloseTo(3, 1);
            }
            const firstRow = layout.filter((card) => Math.abs(card.top - layout[0].top) < 1);
            expect(firstRow).toHaveLength(columns);
            for (const card of firstRow) {
                expect(Math.abs(card.figureTop - layout[0].figureTop)).toBeLessThan(1);
            }
            if (longContent && columns > 1) {
                expect(layout[1].bodyTop - layout[0].bodyTop).toBeGreaterThan(1);
            }
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        });

        it.each([
            [1920, 3],
            [1000, 3],
            [768, 1],
            [375, 1],
        ])('demonstrates bottom-aligned rounded tiles at width %i', async (width, columns) => {
            await setViewport(page, { width, height: 1100 });
            await gotoTestPath('/components/card/example-card-set-with-headline-figures-bottom-aligned-rounded');
            await page.evaluate(() => document.fonts.ready);

            const layout = await page.$$eval('.ons-card', (cards) =>
                cards.map((card) => {
                    const rect = card.getBoundingClientRect();
                    const style = getComputedStyle(card);
                    return {
                        top: rect.top,
                        bottom: rect.bottom,
                        contentBottom: card.querySelector('.ons-card__content').getBoundingClientRect().bottom,
                        alignment: getComputedStyle(card.querySelector('.ons-card__content')).alignSelf,
                        radius: [
                            style.borderTopLeftRadius,
                            style.borderTopRightRadius,
                            style.borderBottomRightRadius,
                            style.borderBottomLeftRadius,
                        ],
                    };
                }),
            );

            expect(layout).toHaveLength(3);
            for (const card of layout) {
                expect(card.alignment).toBe('end');
                expect(card.radius).toEqual(['8px', '8px', '8px', '8px']);
            }
            const firstRow = layout.filter((card) => Math.abs(card.top - layout[0].top) < 1);
            expect(firstRow).toHaveLength(columns);
            for (const card of firstRow) {
                expect(Math.abs(card.bottom - layout[0].bottom)).toBeLessThan(1);
                expect(Math.abs(card.contentBottom - layout[0].contentBottom)).toBeLessThan(1);
            }
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        });
    });

    it.each([
        [undefined, false, 'start', '0px'],
        [undefined, true, 'start', '8px'],
        ['bottom', false, 'end', '0px'],
        ['bottom', true, 'end', '8px'],
    ])('applies independent set-wide variants to every tile (%s, rounded: %s)', async (figureAlignment, rounded, alignment, radius) => {
        await setViewport(page, { width: 1200, height: 1100 });
        await setTestPage('/test', renderCardSet(false, figureAlignment, true, rounded));

        expect(
            await page.$$eval('.ons-card', (cards) =>
                cards.map((card) => ({
                    alignment: getComputedStyle(card.querySelector('.ons-card__content')).alignSelf,
                    radius: getComputedStyle(card).borderRadius,
                })),
            ),
        ).toEqual(Array(5).fill({ alignment, radius }));
    });

    it('ignores conflicting per-card settings and keeps separate sets independent', async () => {
        const cards = [
            renderComponent('card', { ...EXAMPLE_CARD_FEATURE_VARIANT, figureAlignment: 'bottom', rounded: true }),
            renderComponent('card', { ...EXAMPLE_CARD_FEATURE_VARIANT, figureAlignment: 'top', rounded: false }),
        ];
        await setTestPage('/test', renderHeadlineSet(cards) + renderHeadlineSet(cards, 'bottom', true));

        expect(
            await page.$$eval('.ons-card-set--headline-figures', (sets) =>
                sets.map((set) =>
                    Array.from(set.querySelectorAll('.ons-card'), (card) => ({
                        alignment: getComputedStyle(card.querySelector('.ons-card__content')).alignSelf,
                        radius: getComputedStyle(card).borderRadius,
                    })),
                ),
            ),
        ).toEqual([Array(2).fill({ alignment: 'start', radius: '0px' }), Array(2).fill({ alignment: 'end', radius: '8px' })]);
    });

    it('does not pass the outer set variants into a nested headline set', async () => {
        const card = renderComponent('card', EXAMPLE_CARD_FEATURE_VARIANT);
        await setTestPage('/test', renderHeadlineSet([card], 'bottom', true));
        await page.$eval(
            '.ons-card__content',
            (content, innerSet) => content.insertAdjacentHTML('beforeend', innerSet),
            renderHeadlineSet([card]),
        );

        expect(
            await page.$$eval('.ons-card', (cards) =>
                cards.map((card) => ({
                    alignment: getComputedStyle(card.querySelector('.ons-card__content')).alignSelf,
                    radius: getComputedStyle(card).borderRadius,
                })),
            ),
        ).toEqual([
            { alignment: 'end', radius: '8px' },
            { alignment: 'start', radius: '0px' },
        ]);
    });

    it('does not round standard cards, feature cards without figures or standalone headline cards', async () => {
        const unrelatedCards = [
            renderComponent('card', EXAMPLE_CARD_FULL_EXAMPLE),
            renderComponent('card', { ...EXAMPLE_CARD, variant: 'feature' }),
        ];
        await setTestPage(
            '/test',
            renderHeadlineSet(unrelatedCards, 'bottom', true) + renderComponent('card', EXAMPLE_CARD_FEATURE_VARIANT),
        );

        expect(await page.$$eval('.ons-card', (cards) => cards.map((card) => getComputedStyle(card).borderRadius))).toEqual([
            '0px',
            '0px',
            '0px',
        ]);
    });

    describe.each([false, true])('linked feature cards (rounded: %s)', (rounded) => {
        beforeEach(async () => {
            await setViewport(page, { width: 1200, height: 1100 });
            await setTestPage('/test', renderCardSet(false, undefined, true, rounded));
        });

        async function hoverTilePadding() {
            const point = await page.$eval('.ons-card', (card) => {
                const rect = card.getBoundingClientRect();
                return { x: rect.right - 8, y: rect.bottom - 8 };
            });
            await page.mouse.move(point.x, point.y);
            return point;
        }

        it('keeps the stretched link within the tile corners', async () => {
            const corner = await page.$eval('.ons-card', (card) => {
                const rect = card.getBoundingClientRect();
                return {
                    linked: document.elementFromPoint(rect.left + 0.5, rect.top + 0.5).closest('a') !== null,
                    radius: getComputedStyle(card.querySelector('.ons-card__link'), '::after').borderRadius,
                };
            });

            expect(corner).toEqual({ linked: !rounded, radius: rounded ? '8px' : '0px' });
        });

        it('has a blue underlined headline and a tile-wide hover and click target', async () => {
            expect(await cardState()).toMatchObject({
                background: 'rgb(245, 245, 246)',
                color: 'rgb(32, 96, 149)',
                underline: 'underline',
                shadow: 'none',
                radius: Array(4).fill(rounded ? '8px' : '0px'),
            });
            const point = await hoverTilePadding();
            expect(await cardState()).toMatchObject({
                background: 'rgb(233, 239, 244)',
                color: 'rgb(0, 60, 87)',
                underline: 'underline',
                shadow: 'none',
                radius: Array(4).fill(rounded ? '8px' : '0px'),
            });
            await page.mouse.click(point.x, point.y);
            await page.waitForFunction(() => window.location.hash === '#headline-1');
            expect(new URL(page.url()).hash).toBe('#headline-1');
        });

        it('shows yellow focus over hover and supports one native keyboard link', async () => {
            await hoverTilePadding();
            const { bounds } = await cardState();
            await page.keyboard.press('Tab');
            expect(await page.$eval('.ons-card__link', (link) => link === document.activeElement)).toBe(true);
            expect(await cardState()).toMatchObject({
                background: 'rgb(251, 201, 0)',
                shadow: 'rgb(34, 34, 34) 0px 4px 0px 0px',
                outline: 'rgba(0, 0, 0, 0)',
                outlineStyle: 'solid',
                outlineWidth: '2px',
                bounds,
                radius: Array(4).fill(rounded ? '8px' : '0px'),
                color: 'rgb(34, 34, 34)',
                underline: 'underline',
                underlineColor: 'rgb(34, 34, 34)',
            });
            await page.mouse.move(0, 0);
            expect(await cardState()).toMatchObject({
                background: 'rgb(251, 201, 0)',
                color: 'rgb(34, 34, 34)',
                underline: 'underline',
            });
            expect(await page.$$eval('.ons-card a', (links) => links.length)).toBe(1);
            await page.keyboard.press('Enter');
            await page.waitForFunction(() => window.location.hash === '#headline-1');
            expect(new URL(page.url()).hash).toBe('#headline-1');
        });

        it('shows yellow and a dark bottom edge while the tile is pressed', async () => {
            await hoverTilePadding();
            const { bounds } = await cardState();
            await page.mouse.down();
            await page.$eval('.ons-card__link', (link) => link.blur());
            expect(await cardState()).toMatchObject({
                background: 'rgb(251, 201, 0)',
                shadow: 'rgb(34, 34, 34) 0px 4px 0px 0px',
                outline: 'rgba(0, 0, 0, 0)',
                outlineStyle: 'solid',
                outlineWidth: '2px',
                bounds,
                radius: Array(4).fill(rounded ? '8px' : '0px'),
                color: 'rgb(34, 34, 34)',
                underline: 'underline',
                underlineColor: 'rgb(34, 34, 34)',
            });
            await page.mouse.up();
        });

        it('leaves unlinked cards non-interactive', async () => {
            await page.hover('.ons-card:not(.ons-card--linked)');
            expect(
                await page.$eval('.ons-card:not(.ons-card--linked)', (card) => ({
                    links: card.querySelectorAll('a').length,
                    background: getComputedStyle(card).backgroundColor,
                })),
            ).toEqual({ links: 0, background: 'rgb(245, 245, 246)' });
        });

        it.each(['focus', 'active'])('retains a visible tile %s outline in forced colours', async (stateName) => {
            await page.emulateMediaFeatures([{ name: 'forced-colors', value: 'active' }]);
            if (stateName === 'focus') {
                await page.keyboard.press('Tab');
            } else {
                await hoverTilePadding();
                await page.mouse.down();
                await page.$eval('.ons-card__link', (link) => link.blur());
            }
            const state = await cardState();
            expect(state).toMatchObject({ outlineStyle: 'solid', outlineWidth: '2px', shadow: 'none' });
            expect(state.outline).not.toBe(state.background);
            if (stateName === 'active') {
                await page.mouse.up();
            }
        });
    });

    it.each([false, true])('keeps secondary feature-card links independently clickable (rounded: %s)', async (rounded) => {
        await setTestPage(
            '/test',
            renderHeadlineSet(
                [
                    renderComponent('card', {
                        ...EXAMPLE_CARD_FEATURE_VARIANT,
                        body: {
                            ...EXAMPLE_CARD_FEATURE_VARIANT.body,
                            itemsList: [{ text: 'Secondary destination', url: '#secondary' }],
                        },
                    }),
                ],
                undefined,
                rounded,
            ),
        );
        await page.click('a[href="#secondary"]');
        await page.waitForFunction(() => window.location.hash === '#secondary');
        expect(new URL(page.url()).hash).toBe('#secondary');
    });

    it('does not expand standard card title links or apply tile states', async () => {
        await setTestPage('/test', renderComponent('card', EXAMPLE_CARD_FULL_EXAMPLE));
        const point = await page.$eval('.ons-card', (card) => {
            const rect = card.getBoundingClientRect();
            return { x: rect.right - 8, y: rect.bottom - 8 };
        });
        await page.mouse.move(point.x, point.y);
        expect(await cardState()).toMatchObject({ background: 'rgba(0, 0, 0, 0)' });
        expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y).closest('a') === null, point)).toBe(true);
    });
});
