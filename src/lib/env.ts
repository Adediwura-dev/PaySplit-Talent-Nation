/** Feature flags from public VITE_ vars (never secrets). */
export const simulationEnabled = import.meta.env.VITE_ENABLE_SIMULATION === 'true'
