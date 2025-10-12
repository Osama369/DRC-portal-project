// No-op client-side seeder: admin should live only in Supabase Auth.
export async function seedAdminProfileServerSide() {
  // Intentionally left blank to avoid creating admin rows in `profiles`.
  return null;
}

export default { seedAdminProfileServerSide };
