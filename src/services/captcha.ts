/**
 * hCaptcha before the anonymous login that votes need (Supabase refuses that
 * login without a captcha token when protection is on: Authentication →
 * Attack Protection). Invisible mode: the script loads only on a visitor's
 * first vote, and a challenge pops up only when hCaptcha asks for one.
 */

const SITE_KEY = import.meta.env.VITE_HCAPTCHA_SITE_KEY
const SCRIPT_URL = 'https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off&hl=pt'

interface HCaptcha {
  render(container: HTMLElement, options: Record<string, unknown>): string
  execute(widgetId: string): void
  remove(widgetId: string): void
}

declare global {
  interface Window {
    hcaptcha?: HCaptcha
  }
}

let loading: Promise<HCaptcha> | null = null

function loadHCaptcha(): Promise<HCaptcha> {
  loading ??= new Promise<HCaptcha>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => (window.hcaptcha ? resolve(window.hcaptcha) : reject(new Error('Verificação indisponível.')))
    script.onerror = () => reject(new Error('Não foi possível carregar a verificação. Confira a conexão.'))
    document.head.append(script)
  }).catch((error: unknown) => {
    loading = null
    throw error
  })
  return loading
}

/** A fresh hCaptcha token, or undefined when the site has no captcha configured. */
export async function getCaptchaToken(): Promise<string | undefined> {
  if (!SITE_KEY) return undefined
  const hcaptcha = await loadHCaptcha()

  return new Promise<string>((resolve, reject) => {
    // Invisible widget: the container stays empty; hCaptcha shows its own challenge when needed.
    const slot = document.createElement('div')
    document.body.append(slot)

    let widgetId = ''
    let settled = false
    const finish = (settle: () => void) => {
      if (settled) return
      settled = true
      settle()
      // Removing the widget from inside its own callback is not safe: do it next tick.
      setTimeout(() => {
        if (widgetId) hcaptcha.remove(widgetId)
        slot.remove()
      })
    }

    widgetId = hcaptcha.render(slot, {
      sitekey: SITE_KEY,
      size: 'invisible',
      theme: 'dark',
      callback: (token: string) => finish(() => resolve(token)),
      'error-callback': () => finish(() => reject(new Error('A verificação falhou. Tente de novo.'))),
      'expired-callback': () => finish(() => reject(new Error('A verificação expirou. Tente de novo.'))),
      'chalexpired-callback': () => finish(() => reject(new Error('A verificação expirou. Tente de novo.'))),
      'close-callback': () => finish(() => reject(new Error('Verificação cancelada.'))),
    })
    hcaptcha.execute(widgetId)
  })
}
