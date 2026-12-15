export interface Pricing {
  pricePerMinuteClp: number
  taxRate: number
  currency: string
}

export interface WalletRules {
  minBalanceToRentClp: number  // saldo mínimo para iniciar un viaje
}

export interface AppInfo {
  minSupportedVersion: string
}

export interface Config {
  pricing: Pricing
  wallet: WalletRules
  app: AppInfo
}
