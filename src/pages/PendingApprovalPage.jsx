import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { useAuth } from '../context/AuthContext'

export default function PendingApprovalPage() {
  const { user } = useAuth()

  return (
    <main className="min-h-screen bg-creme-light flex items-center justify-center px-6 py-12">
      <section className="w-full max-w-sm bg-white rounded-3xl shadow-xl p-6 text-center">
        <div className="text-5xl mb-4" aria-hidden="true">⏳</div>
        <h1 className="text-2xl font-black text-warm-black">Compte en attente</h1>
        <p className="text-sm text-warm-gray mt-3">
          Votre inscription a bien été enregistrée. Un administrateur doit encore l’approuver.
        </p>
        <p className="text-sm text-warm-gray mt-3">
          Vous pourrez utiliser l’application dès son approbation. Cette page se mettra à jour automatiquement.
        </p>
        {user?.email && <p className="text-xs text-warm-gray mt-4 break-all">{user.email}</p>}
        <button onClick={() => signOut(auth)}
          className="mt-6 w-full border border-gray-200 text-warm-black font-semibold py-3 rounded-xl">
          Se déconnecter
        </button>
      </section>
    </main>
  )
}
