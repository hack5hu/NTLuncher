export const APP_VERSION = '1.0';
export const GITHUB_REPO_URL = 'https://github.com/hack5hu/NTLuncher';
export const GITHUB_RELEASES_PAGE = `${GITHUB_REPO_URL}/releases`;
export const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/hack5hu/NTLuncher/releases/latest';

export interface UpdateCheckResult {
  status: 'available' | 'upToDate' | 'error';
  latestVersion: string;
  releaseUrl: string;
  downloadUrl?: string;
}

const parseVersionParts = (version: string): number[] =>
  version
    .trim()
    .replace(/^v/i, '')
    .split('.')
    .map(part => {
      const num = parseInt(part, 10);
      return Number.isFinite(num) ? num : 0;
    });

export const compareSemver = (current: string, latest: string): number => {
  const a = parseVersionParts(current);
  const b = parseVersionParts(latest);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (bv > av) return 1;
    if (bv < av) return -1;
  }
  return 0;
};

interface GitHubAsset {
  name?: string;
  browser_download_url?: string;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  html_url?: string;
  assets?: GitHubAsset[];
}

export const checkForAppUpdate = async (
  currentVersion: string = APP_VERSION,
): Promise<UpdateCheckResult> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(GITHUB_LATEST_RELEASE_API, {
      headers: {Accept: 'application/vnd.github+json'},
      signal: controller.signal,
    });
    if (response.status === 404) {
      return {
        status: 'upToDate',
        latestVersion: currentVersion,
        releaseUrl: GITHUB_RELEASES_PAGE,
      };
    }
    if (!response.ok) {
      return {
        status: 'error',
        latestVersion: currentVersion,
        releaseUrl: GITHUB_RELEASES_PAGE,
      };
    }
    const data = (await response.json()) as GitHubReleaseResponse;
    const latestTag = String(data?.tag_name || currentVersion);
    const releaseUrl = String(data?.html_url || GITHUB_RELEASES_PAGE);
    const apkAssets = (data?.assets || []).filter(asset =>
      String(asset.name || '').toLowerCase().endsWith('.apk'),
    );
    const preferredApk =
      apkAssets.find(asset =>
        String(asset.name || '').toLowerCase().includes('arm64'),
      ) ?? apkAssets[0];

    const isNewer = compareSemver(currentVersion, latestTag) > 0;
    return {
      status: isNewer ? 'available' : 'upToDate',
      latestVersion: latestTag,
      releaseUrl,
      downloadUrl: preferredApk?.browser_download_url || releaseUrl,
    };
  } catch {
    return {
      status: 'error',
      latestVersion: currentVersion,
      releaseUrl: GITHUB_RELEASES_PAGE,
    };
  } finally {
    clearTimeout(timeout);
  }
};

