// User lookups shared by the auth, profile, resume and match controllers.
import { getSupabase } from '../config/db.js'
import { USER_PUBLIC_FIELDS, unwrap, userFromRow, userToRow } from './mappers.js'

export const normalizeEmail = (value) => String(value || '').toLowerCase().trim()

export async function findUserById(id) {
  if (!id) return null
  const row = unwrap(await getSupabase()
    .from('users')
    .select(USER_PUBLIC_FIELDS)
    .eq('id', id)
    .maybeSingle())
  return userFromRow(row)
}

export async function findUserByEmail(email) {
  const row = unwrap(await getSupabase()
    .from('users')
    .select(USER_PUBLIC_FIELDS)
    .eq('email', normalizeEmail(email))
    .maybeSingle())
  return userFromRow(row)
}

// Auth only: the one lookup that returns the password hash. Never send its result to a client.
export async function findCredentialsByEmail(email) {
  return unwrap(await getSupabase()
    .from('users')
    .select('id, name, email, role, password')
    .eq('email', normalizeEmail(email))
    .maybeSingle())
}

// Throws on a duplicate email (Postgres code 23505 is kept on the error).
export async function insertUser(user) {
  const { data, error } = await getSupabase()
    .from('users')
    .insert(userToRow({ ...user, email: normalizeEmail(user.email) }))
    .select(USER_PUBLIC_FIELDS)
    .single()
  if (error) throw Object.assign(new Error(error.message), { code: error.code })
  return userFromRow(data)
}

export async function updateUser(id, changes) {
  const row = unwrap(await getSupabase()
    .from('users')
    .update(userToRow(changes))
    .eq('id', id)
    .select(USER_PUBLIC_FIELDS)
    .single())
  return userFromRow(row)
}
