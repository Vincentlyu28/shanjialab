export async function register() {
  if (
    process.env.NEXT_RUNTIME === 'nodejs' &&
    process.env.npm_lifecycle_event === 'start:hosted' &&
    process.env.HOSPITAL_OPEN === 'true'
  ) {
    const { initializeRegistration } = await import('./lib/community-launch');
    await initializeRegistration();
  }
}
