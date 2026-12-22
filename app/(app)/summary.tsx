import { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { useTripStore } from '../../src/presentation/stores/tripStore'
import { useAuthStore } from '../../src/presentation/stores/authStore'
import { useConfigStore } from '../../src/presentation/stores/configStore'
import { TripRepositoryImpl } from '../../src/data/repositories/TripRepositoryImpl'
import { openSupportWhatsApp } from '../../src/presentation/support'
import { Icon, type IconName } from '../../src/presentation/components/Icon'
import type { ReuseIntent } from '../../src/domain/entities'
import { Colors, Typography, Spacing, Radius, Shadow } from '../../constants'

const LOGO = require('../../assets/logo-exwood.png')

const tripRepo = new TripRepositoryImpl()

// Opciones de "¿Volverá a usar el scooter?" (T-0074). Textos y estilo según
// la especificación de Exwood del 09/12/2026.
const REUSE_OPTIONS: { intent: ReuseIntent; label: string; icon: IconName }[] = [
  { intent: 'within_1h', label: 'Sí, dentro de 1 hora', icon: 'clock-tag' },
  { intent: 'tomorrow', label: 'Sí, lo devolveré mañana', icon: 'clock-tag' },
  { intent: 'no_pickup', label: 'No, pueden retirarlo', icon: 'truck' },
]
const EXWOOD_GREEN = '#B6E434'

function formatDateTime(iso?: string) {
  if (!iso) return '-'
  const d = new Date(iso)
  return d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
}

function formatDuration(seconds?: number) {
  if (!seconds) return '-'
  const m = Math.floor(seconds / 60)
  return `${m} min`
}

export default function SummaryScreen() {
  const router = useRouter()
  const { lastSummary } = useTripStore()
  const { user } = useAuthStore()
  const trip = lastSummary?.trip
  const initial = user?.name?.[0]?.toUpperCase() ?? '?'

  const subtotal = lastSummary?.subtotal ?? 0
  const iva = lastSummary?.taxAmount ?? 0
  const total = lastSummary?.total ?? trip?.costAmount ?? 0
  const ivaPct = Math.round((lastSummary?.taxRate ?? 0.19) * 100)
  const minutesCharged = lastSummary?.minutesCharged
  const pricePerMinute = lastSummary?.pricePerMinute
  const hasBreakdown = total > 0 && minutesCharged != null && pricePerMinute != null
  const supportWhatsApp = useConfigStore(s => s.config.support.whatsapp)

  const [savingIntent, setSavingIntent] = useState<ReuseIntent | null>(null)
  const [intentError, setIntentError] = useState<string | null>(null)

  // Tocar una opción guarda la respuesta y vuelve al mapa. No hay botón de
  // cierre aparte; "Volver" sale sin responder (queda "sin respuesta").
  async function handleReuseIntent(intent: ReuseIntent) {
    if (!trip || savingIntent) return
    setSavingIntent(intent)
    setIntentError(null)
    try {
      await tripRepo.setReuseIntent(trip.id, intent)
      router.replace('/(app)/map')
    } catch {
      setIntentError('No pudimos guardar tu respuesta. Revisa tu conexión e intenta de nuevo.')
      setSavingIntent(null)
    }
  }

  function handleReportProblem() {
    const detail = trip ? ` con mi viaje #${trip.id}${trip.scooterCode ? ` (scooter ${trip.scooterCode})` : ''}` : ''
    openSupportWhatsApp(supportWhatsApp, `Hola, tuve un problema${detail}: `)
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
          <Text style={styles.backText}>‹ Volver</Text>
        </TouchableOpacity>
        <Image source={LOGO} style={styles.logo} resizeMode="contain" />
        <TouchableOpacity style={styles.avatar} onPress={() => router.push('/(app)/profile')}>
          <Text style={styles.avatarText}>{initial}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Detalle del Viaje</Text>

        <View style={[styles.routeBox, Shadow.card]}>
          <View style={styles.routeIllustration}>
            <View style={styles.routeStart} />
            <View style={styles.routeLine} />
            <View style={styles.routeEnd} />
          </View>
        </View>

        <View style={styles.section}>
          <Row label="Modelo" value="WoodRide - Pro 2.0" />
          <Row label="Código Scooter" value={trip?.scooterCode ?? '-'} />
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Row label="Inicio Viaje" value={formatDateTime(trip?.startedAt)} />
          <Row label="Término Viaje" value={formatDateTime(trip?.endedAt)} />
          <Row label="Duración" value={lastSummary?.durationFormatted ?? formatDuration(trip?.durationSeconds)} />
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Row label="Arrendado" value={total > 0 ? 'Sí' : 'No'} />
          {hasBreakdown && (
            <>
              <Row
                label="Tiempo cobrado"
                value={`${minutesCharged} min × $${Math.round(pricePerMinute!).toLocaleString('es-CL')}`}
              />
              <Row label="Subtotal (neto)" value={`$${Math.round(subtotal).toLocaleString('es-CL')}`} />
            </>
          )}
          <Row
            label={`IVA(${ivaPct}%)`}
            value={total > 0 ? `$${Math.round(iva).toLocaleString('es-CL')}` : '-'}
          />
          <Row
            label="Costo Total"
            value={total > 0 ? `$${Math.round(total).toLocaleString('es-CL')}` : '-'}
            bold
          />
        </View>

        {trip && (
          <View style={styles.reuseCard}>
            <Text style={styles.reuseTitle}>¿Volverá a usar el scooter?</Text>
            <Text style={styles.reuseBody}>
              Indíquenos si volverá a usarlo para saber si lo dejamos disponible o si lo retiramos para devolverlo a su punto de estacionamiento.
            </Text>
            {REUSE_OPTIONS.map(opt => {
              const selected = savingIntent === opt.intent
              return (
                <TouchableOpacity
                  key={opt.intent}
                  style={[styles.reuseOption, selected && styles.reuseOptionSelected]}
                  onPress={() => handleReuseIntent(opt.intent)}
                  disabled={savingIntent !== null}
                >
                  <Icon name={opt.icon} size={20} color={EXWOOD_GREEN} />
                  <Text style={styles.reuseOptionText}>{opt.label}</Text>
                  {selected && <ActivityIndicator color={EXWOOD_GREEN} size="small" />}
                </TouchableOpacity>
              )
            })}
            {intentError && <Text style={styles.reuseError}>{intentError}</Text>}
          </View>
        )}

        {supportWhatsApp && (
          <TouchableOpacity onPress={handleReportProblem} style={styles.reportLink}>
            <Text style={styles.reportLinkText}>¿Tuviste un problema con este viaje? Escríbenos por WhatsApp</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  )
}

function Row({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, bold && styles.labelBold]}>{label}</Text>
      <Text style={[styles.value, bold && styles.valueBold]}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg.primary },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingTop: 56, paddingBottom: Spacing.md,
  },
  backRow: { width: 80 },
  backText: { fontSize: Typography.size.sm, color: Colors.white[60] },
  logo: { width: 90, height: 24 },
  avatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.green[900],
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: Typography.weight.bold, color: Colors.green[500] },

  scroll: { padding: Spacing.lg, paddingBottom: 48, gap: Spacing.lg },
  title: { fontSize: Typography.size['2xl'], fontWeight: Typography.weight.bold, color: Colors.white[100] },

  routeBox: {
    height: 180,
    backgroundColor: '#E5E7EB',
    borderRadius: Radius.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeIllustration: {
    width: '80%', height: 4,
    flexDirection: 'row', alignItems: 'center',
  },
  routeStart: { width: 14, height: 14, borderRadius: 7, backgroundColor: Colors.green[500] },
  routeLine: { flex: 1, height: 3, backgroundColor: Colors.green[500] },
  routeEnd: { width: 14, height: 14, borderRadius: 7, backgroundColor: Colors.green[500] },

  section: { gap: Spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: Typography.size.sm, color: Colors.white[60] },
  labelBold: { fontWeight: Typography.weight.bold, color: Colors.white[100] },
  value: { fontSize: Typography.size.sm, color: Colors.white[100], fontWeight: Typography.weight.medium },
  valueBold: { fontWeight: Typography.weight.bold },
  divider: { height: 1, backgroundColor: Colors.white[10] },

// Tarjeta de la pregunta: medidas y colores de la especificación
  reuseCard: {
    backgroundColor: '#161617', borderColor: '#2E2E30', borderWidth: 1, borderRadius: 20,
    padding: 16, gap: 10,
  },
  reuseTitle: { fontSize: 18, fontWeight: Typography.weight.bold, color: '#F4F7EA' },
  reuseBody: { fontSize: 12.5, lineHeight: 18, color: '#A9AAA6', marginBottom: 4 },
  reuseOption: {
    minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: '#4A4A4D',
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14,
  },
  reuseOptionSelected: { borderColor: EXWOOD_GREEN, backgroundColor: 'rgba(182,228,52,0.14)' },
  reuseOptionText: { flex: 1, fontSize: 15, color: '#F4F7EA' },
  reuseError: { fontSize: Typography.size.sm, color: Colors.red[500] },

  reportLink: { alignItems: 'center', paddingVertical: Spacing.sm },
  reportLinkText: { fontSize: Typography.size.sm, color: Colors.white[60], textDecorationLine: 'underline' },
})
