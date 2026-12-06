const repository = 'aungkhant611658/code-paung-releases'

async function showLatestRelease() {
  const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(4000)
  })
  if (!response.ok) return

  const release = await response.json()
  const version = /^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name)
  if (!version || release.draft || release.prerelease) return

  document.querySelector('[data-version]').textContent = `Version ${version[1]}`
  const filename = `CodePaung-${version[1]}-universal.dmg`
  if (!Array.isArray(release.assets) || !release.assets.some(asset => asset?.name === filename)) return

  const url = `https://github.com/${repository}/releases/download/${release.tag_name}/${filename}`
  for (const link of document.querySelectorAll('[data-download]')) link.href = url
}

// The original release link remains in place when the release API is unavailable.
showLatestRelease().catch(() => {})
