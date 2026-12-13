import { ContentType, Document, DocumentStatus, id } from '../../../../src';

export const spongeBobAuthor: Document = {
  id: id`sponge-bob`,
  store: id`author`,
  path: [],
  variant: id`default`,
  type: ContentType.COLLECTION,
  status: DocumentStatus.DRAFT,
  createdAt: new Date().toISOString(),
  lastModifiedAt: new Date().toISOString(),
  createdBy: '',
  content: {
    name: 'Sponge Bob',
    bio: 'Who lives in a **pineapple** under the sea?',
    expertise: '#IT #sport',
    'social-links': [
      'author__social-links/sponge-bob-social-x:default',
      'author__social-links/sponge-bob-social-reddit:default',
    ],
  },
};

export const spongeBobSocialX: Document = {
  id: id`sponge-bob-social-x`,
  store: id`author__social-links`,
  path: [],
  variant: id`default`,
  type: ContentType.COLLECTION,
  status: DocumentStatus.DRAFT,
  createdAt: new Date().toISOString(),
  lastModifiedAt: new Date().toISOString(),
  createdBy: '',
  content: {
    platform: 'X',
    url: 'https://x.com/Sponge_Bob',
    label: 'X/Twitter',
  },
};

export const spongeBobSocialReddit: Document = {
  id: id`sponge-bob-social-reddit`,
  store: id`author__social-links`,
  path: [],
  variant: id`default`,
  type: ContentType.COLLECTION,
  status: DocumentStatus.DRAFT,
  createdAt: new Date().toISOString(),
  lastModifiedAt: new Date().toISOString(),
  createdBy: '',
  content: {
    platform: 'Reddit',
    url: 'https://www.reddit.com/user/Sponge_Bob/',
    label: 'Reddit',
  },
};
