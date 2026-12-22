export interface Pricing {
  pricePerMinuteClp: number
  taxRate: number
  currency: string
}

export interface WalletRules {
  minBalanceToRentClp: number  // saldo mínimo para iniciar un viaje
}

export interface SupportInfo {
  whatsapp?: string  // número de soporte, solo dígitos con código de país; vacío = sin canal
}

export interface AppInfo {
  minSupportedVersion: string
}

export interface Config {
  pricing: Pricing
  wallet: WalletRules
  support: SupportInfo
  app: AppInfo
}
