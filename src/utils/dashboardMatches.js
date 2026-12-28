export function selectDashboardMatches(matches, codeVersUser) {
  const duels = matches.filter(
    match => codeVersUser[match.homeTeamCode] || codeVersUser[match.awayTeamCode]
  )
  const visibleDuels = duels.slice(0, 3)
  const visibleDuelIds = new Set(visibleDuels.map(match => match.id))
  const upcoming = matches
    .filter(match => match.statut === 'PLANIFIE' && !visibleDuelIds.has(match.id))
    .slice(0, 5)

  return { visibleDuels, upcoming }
}
