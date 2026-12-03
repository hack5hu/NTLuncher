import {checkForAppUpdate, compareSemver} from './updateHelper';

describe('updateHelper', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('compares semantic versions accurately', () => {
    expect(compareSemver('1.0', 'v1.0.1')).toBe(1);
    expect(compareSemver('1.0', 'v1.0.0')).toBe(0);
    expect(compareSemver('1.10.0', 'v1.2.0')).toBe(-1);
  });

  it('returns available with arm64 apk asset when newer tag exists', async () => {
    globalThis.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            tag_name: 'v1.1.0',
            html_url: 'https://github.com/hack5hu/NTLuncher/releases/tag/v1.1.0',
            assets: [
              {
                name: 'app-armeabi-v7a-release.apk',
                browser_download_url: 'https://example.com/v7a.apk',
              },
              {
                name: 'app-arm64-v8a-release.apk',
                browser_download_url: 'https://example.com/arm64.apk',
              },
            ],
          }),
      } as unknown as Response),
    );

    const res = await checkForAppUpdate('1.0');
    expect(res).toEqual({
      status: 'available',
      latestVersion: 'v1.1.0',
      releaseUrl: 'https://github.com/hack5hu/NTLuncher/releases/tag/v1.1.0',
      downloadUrl: 'https://example.com/arm64.apk',
    });
  });

  it('treats 404 (no releases yet) as upToDate and network error as error', async () => {
    globalThis.fetch = jest.fn(() =>
      Promise.resolve({ok: false, status: 404} as unknown as Response),
    );
    expect((await checkForAppUpdate('1.0')).status).toBe('upToDate');

    globalThis.fetch = jest.fn(() => Promise.reject(new Error('Network down')));
    expect((await checkForAppUpdate('1.0')).status).toBe('error');
  });
});
