import { parseAvatar } from './avatar.js'

export function buildRegistrationProfile({
  uid,
  prenom,
  nom,
  email,
  photoUrl = '',
  photoDriveId = '',
  avatar = null,
  inviteCode,
  createdAt = Date.now(),
}) {
  const parsedAvatar = parseAvatar(avatar)
  return {
    uid,
    prenom,
    nom,
    email,
    photoUrl,
    photoDriveId,
    ...(parsedAvatar ? { avatar: parsedAvatar } : {}),
    countryCodes: [],
    isAdmin: false,
    approved: true,
    inviteCode,
    createdAt,
  }
}
