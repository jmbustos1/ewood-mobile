import type { Trip, TripSummary, ReuseIntent } from '../entities'

export interface EndTripParams {
  tripId: number
  lat: number
  lng: number
}

export interface TripRepository {
  /** scooterCode: código que escribió el usuario; el backend verifica que corresponda al scooter. */
  startTrip(scooterId: number, scooterCode: string): Promise<Trip>
  endTrip(params: EndTripParams): Promise<TripSummary>
  /** Guarda la respuesta a "¿Volverá a usar el scooter?" de un viaje terminado. */
  setReuseIntent(tripId: number, intent: ReuseIntent): Promise<void>
  getActiveTrip(): Promise<Trip | null>
  getTripHistory(): Promise<Trip[]>
  getTripById(id: number): Promise<Trip>
}
