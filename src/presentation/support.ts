import { Linking } from 'react-native'

/**
 * Abre WhatsApp con el número de soporte y un mensaje ya escrito (T-0076).
 * `number` viene de /api/config (solo dígitos, con código de país).
 * Retorna false si no hay número o no se pudo abrir.
 */
export async function openSupportWhatsApp(number: string | undefined, message: string): Promise<boolean> {
  if (!number) return false
  try {
    await Linking.openURL(`https://wa.me/${number}?text=${encodeURIComponent(message)}`)
    return true
  } catch {
    return false
  }
}
