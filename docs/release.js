const repository = 'aungkhant611658/code-paung-releases'
const releasesPath = `/${repository}/releases`
const releaseVersion = document.querySelector('[data-version]')
const installers = [
  { platform: 'macos', label: 'macOS Universal · DMG', filename: /^CodePaung-\d+\.\d+\.\d+-universal\.dmg$/ },
  { platform: 'windows', label: 'Windows x64 Preview · EXE', filename: /^CodePaung-\d+\.\d+\.\d+-windows-x64-setup\.exe$/ },
  { platform: 'linux', label: 'Ubuntu / Debian x64 Preview · DEB', filename: /^CodePaung-\d+\.\d+\.\d+-linux-amd64\.deb$/ }
]

function fetchReleases(suffix) {
  return fetch(`https://api.github.com/repos${releasesPath}${suffix}`, {
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(4000)
  })
}

async function showLatestRelease() {
  const response = await fetchReleases('/latest')
  if (!response.ok) return

  const release = await response.json()
  const version = /^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name)
  if (!version || release.draft || release.prerelease) return

  releaseVersion.textContent = `v${version[1]} release notes`
  const assets = Array.isArray(release.assets) ? release.assets : []
  for (const { platform, filename } of installers) {
    const asset = assets.find(asset =>
      typeof asset?.name === 'string' &&
      asset.name.startsWith(`CodePaung-${version[1]}-`) &&
      filename.test(asset.name) &&
      (!asset.state || asset.state === 'uploaded')
    )
    const url = downloadUrl(asset)
    if (!url || new URL(url).pathname !== `${releasesPath}/download/${release.tag_name}/${asset.name}`) continue

    for (const link of document.querySelectorAll(`[data-download="${platform}"]`)) {
      link.href = url
      const label = link.querySelector('[data-download-label]')
      if (label) label.textContent = label.dataset.downloadLabel
    }
  }
}

function element(tag, value, className) {
  const node = document.createElement(tag)
  if (value) node.textContent = value
  if (className) node.className = className
  return node
}

function downloadUrl(asset) {
  const prefix = `https://github.com${releasesPath}/download/`
  if (typeof asset?.browser_download_url === 'string' && asset.browser_download_url.startsWith(prefix)) {
    const url = new URL(asset.browser_download_url)
    if (url.pathname.startsWith(`${releasesPath}/download/`)) return url.href
  }
}

const dateFormat = new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: 'long', timeZone: 'UTC' })

function releaseCard(release) {
  const card = element('article', '', 'release-card')
  const title = typeof release.name === 'string' ? release.name.trim() : ''
  const heading = element('h2', title || release.tag_name)
  heading.tabIndex = -1
  card.append(heading)

  const metadata = element('p', '', 'release-meta')
  if (title && title !== release.tag_name) {
    metadata.append(element('span', release.tag_name))
  }
  const published = new Date(release.published_at || release.created_at)
  if (!Number.isNaN(published.getTime())) {
    const time = element('time', dateFormat.format(published))
    time.dateTime = published.toISOString()
    metadata.append(time)
  }
  if (release.prerelease) metadata.append(element('span', 'Pre-release', 'release-badge'))
  if (metadata.childElementCount) card.append(metadata)

  const body = typeof release.body === 'string' ? release.body.trim() : ''
  if (body) {
    const notes = element('details', '', 'release-notes')
    notes.append(element('summary', 'Release notes'), element('p', body))
    card.append(notes)
  }

  const downloads = element('ul', '', 'release-assets')
  for (const asset of Array.isArray(release.assets) ? release.assets : []) {
    const url = downloadUrl(asset)
    if (!url || !asset.name) continue
    const item = element('li')
    const installer = installers.find(({ filename }) => filename.test(asset.name))
    const label = installer?.label || asset.name
    const link = element('a', label, 'text-link')
    link.href = url
    link.setAttribute('aria-label', `Download ${label}`)
    item.append(link)
    downloads.append(item)
  }
  if (downloads.childElementCount) {
    card.append(element('h3', 'Downloads', 'release-assets-heading'), downloads)
  }
  return card
}

function showReleaseHistory(list) {
  const status = document.querySelector('[data-release-status]')
  const more = document.querySelector('[data-release-more]')
  const pageSize = 10
  const seen = new Set()
  let page = 1

  async function loadPage() {
    more.disabled = true
    status.textContent = page === 1 ? 'Loading releases…' : 'Loading older releases…'

    try {
      const response = await fetchReleases(`?per_page=${pageSize}&page=${page}`)
      if (!response.ok) throw new Error('Release API unavailable')
      const releases = await response.json()
      if (!Array.isArray(releases)) throw new Error('Unexpected release response')

      const cards = []
      for (const release of releases) {
        if (!release?.tag_name || release.draft || seen.has(release.tag_name)) continue
        cards.push(releaseCard(release))
        seen.add(release.tag_name)
      }
      list.append(...cards)
      const pagination = response.headers.get('Link')
      more.hidden = pagination ? !pagination.includes('rel="next"') : releases.length < pageSize
      more.textContent = 'Load older releases'
      status.textContent = list.childElementCount ? '' : 'No public releases are available yet.'
      if (page > 1) {
        if (cards.length) cards[0].querySelector('h2').focus()
        else status.textContent = more.hidden ? 'You’ve reached the oldest release.' : 'No additional releases on this page.'
      }
      page++
    } catch {
      status.textContent = page === 1 ? 'Couldn’t load releases right now.' : 'Couldn’t load older releases right now.'
      more.textContent = 'Try again'
      more.hidden = false
    } finally {
      more.disabled = false
    }
  }

  more.addEventListener('click', loadPage)
  loadPage()
}

// Keep the landing page’s original links when the API is unavailable.
if (releaseVersion) showLatestRelease().catch(() => {})
const releaseList = document.querySelector('[data-release-list]')
if (releaseList) showReleaseHistory(releaseList)
