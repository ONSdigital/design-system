| Name    | Type                      | Required | Description                                                |
| ------- | ------------------------- | -------- | ---------------------------------------------------------- |
| title   | `Object<Title>`           | true     | [Card title settings](#title).                             |
| image   | `Object<Image>` or `true` | false    | [Image settings](#image), or `true` to show a placeholder. |
| body    | `Object<Body>`            | true     | [Card body settings](#body).                               |
| variant | string                    | false    | Set to `"feature"` for a feature card.                     |

## Headline figure parent macro

Use `onsHeadlineFigures` to render headline cards and their grid wrappers:

```njk
{% from "components/card/_headline-figures-macro.njk" import onsHeadlineFigures %}

{{ onsHeadlineFigures({
    "cards": headlineCards,
    "bottomAligned": true,
    "rounded": true
}) }}
```

| Name          | Type          | Required | Description                                                                                                                  |
| ------------- | ------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| cards         | array`<Card>` | true     | Cards in display order, using `title`, optional `image` and `body` with `body.figure`. The parent sets `variant: 'feature'`. |
| bottomAligned | boolean       | false    | Bottom-align all content groups. Defaults to `false` (top aligned).                                                          |
| rounded       | boolean       | false    | Apply 8px corners to all tiles. Defaults to `false` (square).                                                                |

The flags are independent and apply to the whole set. Supply the outer page container to control its width.

The parent is optional. You can still use `onsCard` with manually authored grid markup, as shown below.

## Headline figure layout

Headline feature cards use two shared grid rows. `onsCard` adds these wrappers automatically:

- `ons-card__heading`: image, title and optional subtitle.
- `ons-card__content`: figure, supporting text and optional list, separated by an 8px gap at the default font size.

Figure tops align by default. Supporting text stays below its figure and moves down when the figure wraps. Bottom alignment aligns the entire content group, not individual figure bottoms.

### Manual layout

Use `ons-grid ons-grid-flex-gap ons-card-set--headline-figures` on the set container. Place each feature card inside an `ons-grid__col ons-grid__col--flex-col` wrapper. Configure alignment and corners on the set, not individual cards:

| Optional container classes                          | Treatment for every headline tile in the set |
| --------------------------------------------------- | -------------------------------------------- |
| None                                                | Top aligned, square corners                  |
| `ons-card-set--figure-bottom`                       | Bottom aligned, square corners               |
| `ons-card-set--rounded`                             | Top aligned, 8px corners                     |
| `ons-card-set--figure-bottom ons-card-set--rounded` | Bottom aligned, 8px corners                  |

For example, to apply both options:

```html
<div class="ons-grid ons-grid-flex-gap ons-card-set--headline-figures ons-card-set--figure-bottom ons-card-set--rounded">
    <!-- Grid columns containing onsCard output -->
</div>
```

Modifiers apply only to headline feature cards in that set, not standard cards, cards without figures, standalone cards or nested sets.

The previous per-card `figureAlignment` and `rounded` options, and `ons-card--figure-bottom` and `ons-card--rounded` classes, are no longer supported. Use the parent flags or set-level classes instead.

### Examples

- [Manual grid layout](example-card-set-with-headline-figures.html): short content using `onsCard` and grid wrappers.
- [Long content](example-card-set-with-headline-figures-long-content.html): parent macro with wrapping headings, figures and text.
- [Long content without horizontal preview padding](example-card-set-with-headline-figures-full-page.html): the same tiles with only the page container gutters.
- [Bottom aligned and rounded](example-card-set-with-headline-figures-bottom-aligned-rounded.html): parent macro with both flags.

Sets use responsive gutters and a `1rem` vertical gap on mobile. Two or three tiles stack when there is not enough space; three tiles also stack below a viewport width of `980px`. Four tiles display in pairs before stacking. Sets of five or more wrap automatically.

## Feature card links

Setting `title.url` makes the whole feature tile clickable. Secondary links remain independently clickable. Standard cards keep title-only links.

## Image

| Name           | Type   | Required | Description                                          |
| -------------- | ------ | -------- | ---------------------------------------------------- |
| smallSrc       | string | true     | Non-retina image path.                               |
| largeSrc       | string | false    | Retina image path.                                   |
| alt            | string | false    | Alternative text. Leave empty for decorative images. |
| placeholderUrl | string | false    | Base path for the placeholder image.                 |

## Title

| Name         | Type   | Required | Description                                        |
| ------------ | ------ | -------- | -------------------------------------------------- |
| text         | string | true     | Title text.                                        |
| subtitle     | string | false    | Subtitle text.                                     |
| headingLevel | int    | false    | Heading level. Defaults to `2`.                    |
| classes      | string | false    | Title font size classes. Defaults to `ons-u-fs-m`. |
| url          | string | false    | Title link URL.                                    |
| id           | string | true     | Title element ID.                                  |

## Body

| Name      | Type                                                        | Required | Description                                        |
| --------- | ----------------------------------------------------------- | -------- | -------------------------------------------------- |
| figure    | string                                                      | false    | Headline figure. Required by `onsHeadlineFigures`. |
| text      | string                                                      | true     | Supporting text.                                   |
| id        | string                                                      | true     | Supporting text element ID.                        |
| itemsList | `Array<ListItem>` [_(ref)_](/foundations/typography/#lists) | false    | Supporting list items.                             |
