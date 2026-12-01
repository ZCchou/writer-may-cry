import { clean, prerelease } from 'semver'
import { z } from 'zod'
import type { ReleaseInfo } from './update-controller'

export function selectNativeRelease(result: { isUpdateAvailable: boolean; updateInfo: ReleaseInfo } | null, currentVersion: string): ReleaseInfo {
  return result?.isUpdateAvailable ? { version: result.updateInfo.version } : { version: currentVersion }
}

const releaseSchema = z.object({ tag_name: z.string(), draft: z.boolean().optional(), prerelease: z.boolean().optional(), assets: z.array(z.object({ name: z.string() })).min(1) })
export function parseGitHubRelease(value: unknown): ReleaseInfo | null {
  const result = releaseSchema.safeParse(value)
  if (!result.success || result.data.draft || result.data.prerelease) return null
  const version = clean(result.data.tag_name)
  return version && !prerelease(version) ? { version } : null
}
