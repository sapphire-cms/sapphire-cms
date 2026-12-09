[![npm](https://img.shields.io/npm/v/@sapphire-cms/core.svg)](http://npm.im/@sapphire-cms/core)

# Core

The environment-agnostic, lightweight, and embeddable engine of Sapphire CMS.

The **Core** is the heart of Sapphire CMS. It encapsulates the full complexity of content management while
remaining completely agnostic of its runtime environment. This design makes it highly portable and easy to embed in any JavaScript-based platform.

Built to run wherever JavaScript runs - from traditional servers to serverless and edge environments -
the Core delegates all interaction with the outside world to pluggable **layers**,
provided by a rich ecosystem of official and community **modules**.

## Default Module

While most Sapphire CMS capabilities come from external modules, the Core ships with a built-in default module.
This built-in module provides a few out-of-the-box layers, including:

- `content`
- `render`

### Default Content Layer

The default content layer provides the essential **field types** and **validators** expected from any modern CMS.
It enables powerful and flexible content modeling out of the box.

#### Field Types

- `check` - A simple boolean field accepting yes/no values.
- `group` - A special field type that groups multiple fields together.
- `media` - A reference for image or video managed by the CMS.
- `number` - A field that stores numeric values only.
- `reference` - A field used to reference other documents within the CMS.
- `rich-text` - Stores large chunks of formatted text, designed for core document content.
- `tag` - Allows attaching custom tags to documents.
- `text` - Labels or short unformatted text values.
- `url` - Absolute URL.
- `date` - Local calendar date.
- `time` - Time of day without date or timezone information.
- `date-time` - A calendar date and time in UTC.

For a complete guide to field types, check the [official documentation](https://sapphire-cms.io/docs/content-modeling/field-types).

#### Field Validators

- `between` - Ensures that a field’s numeric value falls within a specified range.
- `integer` - Ensures that the field value is an integer.
- `required` - Ensures the value for the field is provided.
- `length` - Ensures that a field’s string value has a length within a specified range.
- `pattern` - Ensures that a field’s string value matches a specified regular expression.

Full details and usage examples can be found in the [field validators documentation](https://sapphire-cms.io/docs/content-modeling/field-validators).

### Default Render Layer

The default render layer includes a single basic renderer named `json`, which outputs documents as raw JSON.

Usage example:

```yaml
# ./sapphire-cms-data/pipelines/docs-to-ts.yaml

name: docs-to-ts
source: docs
target: '@node'
render: 'json'
```
