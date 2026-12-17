Breadcrumb labels wrap naturally at word boundaries, with following links continuing on the same line where space allows. Below 500px, only the last breadcrumb is shown as a back link.

| Name      | Type                     | Required | Description                                                                                                                                                                                                                                           |
| --------- | ------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| classes   | string                   | false    | Custom classes to add to the breadcrumbs `nav` element                                                                                                                                                                                                |
| ariaLabel | string                   | false    | The `aria-label` added to the `nav` element. Defaults to “Breadcrumbs”.                                                                                                                                                                               |
| id        | string                   | false    | The `id` added to the `nav` element                                                                                                                                                                                                                   |
| itemsList | `Array<BreadcrumbsItem>` | true     | An array of [breadcrumb items](#breadcrumbsitem)                                                                                                                                                                                                      |
| variant   | string                   | false    | When using breadcrumbs alongside a hero banner, set variant to "grey", "dark", "pale-blue" or "navy-blue" to match the colour of the hero and make the breadcrumbs visually integrated within the hero. Use this option only alongside a hero banner. |
| wide      | boolean                  | false    | Set to “true” to increase the maximum width of the layout container to 1280px                                                                                                                                                                         |
| fullWidth | boolean                  | false    | Set to “true” to increase the maximum width of the layout container to the full width of the viewport                                                                                                                                                 |

## BreadcrumbsItem

| Name        | Type   | Required | Description                                                                  |
| ----------- | ------ | -------- | ---------------------------------------------------------------------------- |
| itemClasses | string | false    | Custom classes to add to the breadcrumbs list item                           |
| linkClasses | string | false    | Custom classes to add to the breadcrumb link                                 |
| id          | string | false    | The ID added to the breadcrumb link                                          |
| url         | string | true     | The URL for the breadcrumb link                                              |
| text        | string | true     | The title of the page the breadcrumb is linking to                           |
| attributes  | object | false    | HTML attributes (for example, data attributes) to add to the breadcrumb link |
