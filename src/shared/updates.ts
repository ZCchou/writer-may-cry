export const RELEASE_URL = 'https://github.com/ZCchou/writer-may-cry/releases/latest'
export const RELEASE_API = 'https://api.github.com/repos/ZCchou/writer-may-cry/releases/latest'
export type UpdateAction = 'check' | 'download' | 'install' | 'open-release'
export interface UpdateState {
  status: 'idle' | 'checking' | 'available' | 'current' | 'downloading' | 'downloaded' | 'installing' | 'error'
  mode: 'automatic' | 'manual'
  currentVersion: string
  availableVersion: string | null
  progress: number
  message: string
  releaseUrl: string
}
