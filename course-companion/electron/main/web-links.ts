import { dialog, shell, type BrowserWindow } from 'electron'

export function routeWebLinks(owner: BrowserWindow): void {
  const openLink = (url: string) => {
    const destination = URL.parse(url)
    if (destination?.protocol !== 'https:') return

    void shell.openExternal(destination.href).catch(() => {
      if (owner.isDestroyed()) return
      return dialog.showMessageBox(owner, {
        type: 'warning',
        message: `Không thể mở ${destination.host} trong trình duyệt.`
      })
    })
  }

  owner.webContents.setWindowOpenHandler(({ url }) => {
    openLink(url)
    return { action: 'deny' }
  })
  owner.webContents.on('will-navigate', (event) => {
    // Allow a reload of the course page, including the dev renderer.
    if (event.url === owner.webContents.getURL()) return
    event.preventDefault()
    openLink(event.url)
  })
}
