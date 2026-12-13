import { test, beforeAll, describe, expect } from 'vitest';
import { TestCMS } from './support';

describe('After CMS is initialized', () => {
  let cms: TestCMS;

  beforeAll(async () => {
    cms = await TestCMS.create();
    return cms.run();
  });

  test('CMS stores are created', () => {
    expect(cms.persistence.storeSet).toEqual(
      new Set([
        'cms-media',
        'cms-media__metadata',

        'content-map',
        'content-map-stores',
        'content-map-documents',
        'content-map-variants',
        'content-map-artifacts',
        'content-map-locations',
      ]),
    );
  });
});
