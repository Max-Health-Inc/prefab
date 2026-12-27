---
url: /prefab/reference/api/actions/classes/OpenLink.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / OpenLink

# Class: OpenLink

Defined in: [actions/client.ts:127](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L127)

Base interface all actions implement

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new OpenLink(url, target?): OpenLink;
```

Defined in: [actions/client.ts:128](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L128)

#### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `url` | `string` | `undefined` |
| `target` | `string` | `'_blank'` |

#### Returns

`OpenLink`

## Properties

### url

```ts
readonly url: string;
```

Defined in: [actions/client.ts:129](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L129)

***

### target

```ts
readonly target: string = '_blank';
```

Defined in: [actions/client.ts:130](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L130)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/client.ts:133](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L133)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
