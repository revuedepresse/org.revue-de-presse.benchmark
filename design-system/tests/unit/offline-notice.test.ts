import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const componentPath = join(__dirname, '../..', 'src/components/OfflineNotice.vue');

const render = async (props: Record<string, unknown> = {}): Promise<string> => {
  const { createSSRApp, h } = await import('vue');
  const { renderToString } = await import('vue/server-renderer');
  const component = (await import(/* @vite-ignore */ componentPath)).default;

  return renderToString(createSSRApp({ render: () => h(component, props) }));
};

describe('OfflineNotice', () => {
  it('announces itself to a screen reader without stealing focus', async () => {
    const html = await render({});

    expect(html).toContain('role="status"');
  });

  it('says the network is gone', async () => {
    expect(await render({})).toContain('Hors connexion');
  });

  it('says when the ranking on screen was downloaded', async () => {
    const html = await render({ at: new Date('2026-12-25T21:05:00Z'), locale: 'fr-FR' });

    expect(html).toMatch(/Classement téléchargé à \d{2}[:h]\d{2}/);
  });

  it('still reads sensibly when that time is unknown', async () => {
    const html = await render({ at: null });

    expect(html).toContain('déjà été téléchargé');
    expect(html).not.toContain('{time}');
  });

  it('carries an icon that adds nothing for a screen reader to read', async () => {
    const html = await render({});

    expect(html).toContain('rdp-offline-icon');
    expect(html).toContain('aria-hidden="true"');
  });
});
