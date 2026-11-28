[![npm](https://img.shields.io/npm/v/@sapphire-cms/aot.svg)](http://npm.im/@sapphire-cms/aot)

# AOT

Ahead-of-Time compiler and bundler for Sapphire CMS.

## Install

```shell
sapphire-cms package install aot
```

or

```yaml
scms pkg i aot
```

## Usage

```shell
scms build
```

## Parameters

| Parameter | Type     | Mandatory | Description                                                                                        |
| --------- | -------- | --------- | -------------------------------------------------------------------------------------------------- |
| dist      | string   | no        | Path to the output directory, either absolute or relative to the project root. Defaults to `dist`. |
| formats   | string[] | no        | Module formats in which bundles are generated. Defaults to `["esm", "cjs"]`.                       |
| minify    | boolean  | no        | Whether to generate minified versions of the bundles. Defaults to `false`.                         |
