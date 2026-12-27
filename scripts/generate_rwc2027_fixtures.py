from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from pathlib import Path

PHASES = {
    'Round of 16': 'HUITIEMES',
    'Quarter-finals': 'QUARTS',
    'Semi-finals': 'DEMIS',
    'Bronze final': 'TROISIEME_PLACE',
    'Final': 'FINALE',
}
STADIUMS = {'Lang Park': 'Brisbane Stadium'}
CODE_ALIASES = {'JPN': 'JAP', 'JAP': 'JAP', 'TGA': 'TON', 'TON': 'TON'}
NAME_TO_CODE = {
    'australia': 'AUS', 'aus': 'AUS', 'hong kong': 'HKG', 'hkg': 'HKG',
    'new zealand': 'NZL', 'nzl': 'NZL', 'chile': 'CHI', 'chi': 'CHI',
    'south africa': 'RSA', 'rsa': 'RSA', 'italy': 'ITA', 'ita': 'ITA',
    'georgia': 'GEO', 'geo': 'GEO', 'romania': 'ROM', 'rom': 'ROM',
    'fiji': 'FIJ', 'fij': 'FIJ', 'spain': 'ESP', 'esp': 'ESP',
    'argentina': 'ARG', 'arg': 'ARG', 'canada': 'CAN', 'can': 'CAN',
    'scotland': 'SCO', 'sco': 'SCO', 'uruguay': 'URU', 'uru': 'URU',
    'ireland': 'IRE', 'ire': 'IRE', 'portugal': 'POR', 'por': 'POR',
    'france': 'FRA', 'fra': 'FRA', 'usa': 'USA', 'united states': 'USA',
    'japan': 'JAP', 'jpn': 'JAP', 'jap': 'JAP', 'samoa': 'SAM', 'sam': 'SAM',
    'wales': 'WAL', 'wal': 'WAL', 'zimbabwe': 'ZIM', 'zim': 'ZIM',
    'england': 'ENG', 'eng': 'ENG', 'tonga': 'TON', 'ton': 'TON',
}


def app_code(value: str | None) -> str | None:
    if not value:
        return None
    code = value.strip().upper()
    return CODE_ALIASES.get(code, code)


def provider_code(team: dict) -> str | None:
    for key in ('shortName', 'code', 'abbreviation'):
        raw = team.get(key)
        if raw:
            code = app_code(str(raw))
            if code in NAME_TO_CODE.values():
                return code
    return NAME_TO_CODE.get(team.get('name', '').strip().lower())


def pair_key(home: str, away: str) -> tuple[str, str]:
    return tuple(sorted((home, away)))


def placeholder_code(source_id: str, side: str) -> str:
    prefix = re.sub(r'[^A-Z0-9]+', '_', source_id.upper()).strip('_')
    return f'TBD_{prefix}_{side.upper()}'


def french_placeholder(label: str) -> str:
    pool = re.fullmatch(r'(\d+)(?:st|nd|rd|th) Pool ([A-F](?:/[A-F])*)', label)
    if pool:
        position, pools = pool.groups()
        ordinal = {'1': '1er', '2': '2e', '3': '3e'}[position]
        if '/' in pools:
            return f'{ordinal} des poules {pools}'
        return f'{ordinal} de la poule {pools}'
    winner = re.fullmatch(r'Winner (R16|QF|SF) (\d+)', label)
    if winner:
        stage, number = winner.groups()
        if stage == 'SF':
            return f'Vainqueur de la SF {number}'
        return f'Vainqueur du {stage} {number}'
    runner_up = re.fullmatch(r'RU SF (\d+)', label)
    if runner_up:
        return f'Perdant de la SF {runner_up.group(1)}'
    raise ValueError(f'No French placeholder translation for {label!r}')


def js_string(value: str) -> str:
    return "'" + value.replace('\\', '\\\\').replace("'", "\\'") + "'"


def main() -> None:
    parser = argparse.ArgumentParser(description='Generate the app RWC 2027 fixture data from parsed Wikipedia JSON.')
    parser.add_argument('--cache-dir', type=Path, required=True)
    parser.add_argument('--repo', type=Path, required=True)
    args = parser.parse_args()

    fixtures = json.loads((args.cache_dir / 'rwc2027-wikipedia-fixtures.json').read_text(encoding='utf-8'))
    provider_events = json.loads((args.cache_dir / 'rwc2027-all.json').read_text(encoding='utf-8'))
    assert len(fixtures) == 52
    assert len(provider_events) == 36

    provider = {}
    for event in provider_events:
        home = provider_code(event.get('homeTeam', {}))
        away = provider_code(event.get('awayTeam', {}))
        assert home and away, event.get('id')
        provider[pair_key(home, away)] = {
            'id': str(event['id']), 'home': home, 'away': away,
            'timestamp': int(event['startTimestamp'] * 1000),
        }
    assert len(provider) == 36

    rows = []
    placeholders = {}
    for fixture in fixtures:
        stage = fixture['stage']
        pool = stage.startswith('Pool ')
        phase = 'PHASE_DE_POULES' if pool else PHASES[stage]
        group = stage[-1] if pool else ''
        source_id = fixture['sourceId']
        codes = {}
        names = {}
        for side in ('home', 'away'):
            slot = fixture[side]
            if slot['placeholder']:
                assert not pool
                code = placeholder_code(source_id, side)
                name = french_placeholder(slot['label'])
                placeholders[code] = name
            else:
                code = app_code(slot['code'])
                name = None
            codes[side] = code
            names[side] = name

        sports_id = ''
        if pool:
            other = provider[pair_key(codes['home'], codes['away'])]
            assert (other['home'], other['away']) == (codes['home'], codes['away']), source_id
            assert other['timestamp'] == fixture['kickoff']['timestamp'], source_id
            sports_id = other['id']

        rows.append({
            'sourceId': source_id,
            'sourcePage': fixture['sourcePage'],
            'stage': stage,
            'phase': phase,
            'group': group,
            'homeCode': codes['home'],
            'awayCode': codes['away'],
            'homeName': names['home'],
            'awayName': names['away'],
            'timestamp': fixture['kickoff']['timestamp'],
            'stadium': STADIUMS.get(fixture['stadium'], fixture['stadium']),
            'city': fixture['city'],
            'sportsDbId': sports_id,
        })

    assert len(rows) == 52
    assert Counter(row['phase'] for row in rows) == {
        'PHASE_DE_POULES': 36, 'HUITIEMES': 8, 'QUARTS': 4,
        'DEMIS': 2, 'TROISIEME_PLACE': 1, 'FINALE': 1,
    }
    assert len(placeholders) == 32
    assert len({row['sourceId'] for row in rows}) == 52
    assert len({row['sportsDbId'] for row in rows if row['sportsDbId']}) == 36
    real_codes = ({row['homeCode'] for row in rows} | {row['awayCode'] for row in rows}) - set(placeholders)
    assert len(real_codes) == 24

    lines = [
        '// Generated from Wikipedia RWC 2027 rugbybox templates; do not edit by hand.',
        '// Wikipedia text: CC BY-SA 4.0. See ATTRIBUTION.md and scripts/generate_rwc2027_fixtures.py.',
        'export const RWC2027_FIXTURES = [',
    ]
    previous_group = None
    for row in rows:
        group = row['group'] or row['phase']
        if group != previous_group:
            if previous_group is not None:
                lines.append('')
            label = f"Pool {row['group']}" if row['group'] else row['stage']
            lines.append(f'  // {label}')
            previous_group = group
        fields = [
            f"homeTeamCode: {js_string(row['homeCode'])}",
            f"awayTeamCode: {js_string(row['awayCode'])}",
            f"phase: {js_string(row['phase'])}",
            f"groupe: {js_string(row['group'])}",
            f"dateTimestamp: {row['timestamp']}",
            f"stade: {js_string(row['stadium'])}",
            f"ville: {js_string(row['city'])}",
            f"wikiSourceId: {js_string(row['sourceId'])}",
            f"sportsDbId: {js_string(row['sportsDbId'])}",
        ]
        if row['homeName']:
            fields.insert(2, f"homeTeamName: {js_string(row['homeName'])}")
            fields.insert(3, f"awayTeamName: {js_string(row['awayName'])}")
        lines.append('  { ' + ', '.join(fields) + ' },')
    lines.append(']')
    lines.append('')
    (args.repo / 'src/data/rwc2027fixtures.js').write_text('\n'.join(lines), encoding='utf-8')

    placeholder_lines = [
        '// Generated qualifier slots. Stable codes let results replace placeholders without changing match identity.',
        'export const PLACEHOLDER_NAMES = Object.freeze({',
    ]
    for code, name in sorted(placeholders.items()):
        placeholder_lines.append(f'  {js_string(code)}: {js_string(name)},')
    placeholder_lines += [
        '})',
        '',
        'export function isPlaceholderCode(code) {',
        '  return typeof code === \'string\' && Object.hasOwn(PLACEHOLDER_NAMES, code)',
        '}',
        '',
    ]
    (args.repo / 'src/data/placeholders.js').write_text('\n'.join(placeholder_lines), encoding='utf-8')

    expected_dir = args.repo / 'tests/fixtures'
    expected_dir.mkdir(parents=True, exist_ok=True)
    (expected_dir / 'rwc2027-expected.json').write_text(
        json.dumps(rows, indent=2, ensure_ascii=False) + '\n', encoding='utf-8'
    )
    print('GENERATED', len(rows), 'fixtures;', len(placeholders), 'placeholder slots;', len(provider), 'provider IDs')
    print('PHASES', dict(Counter(row['phase'] for row in rows)))


if __name__ == '__main__':
    main()
