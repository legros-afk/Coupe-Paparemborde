"""Parse the seven Wikipedia RWC 2027 pages into fixture JSON.

Use --fetch to refresh the cached wikitext through the public MediaWiki API,
then run scripts/generate_rwc2027_fixtures.py with the same cache directory.
Wikipedia text is CC BY-SA 4.0; see ATTRIBUTION.md.
"""
from __future__ import annotations

import argparse
import json
import re
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Populated from command-line arguments in main().
ROOT: Path
REPO: Path
MONTHS = {name: index for index, name in enumerate([
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
], 1)}
NAME_TO_CODE = {
    'australia': 'AUS', 'hong kong': 'HKG', 'new zealand': 'NZL', 'chile': 'CHI',
    'south africa': 'RSA', 'italy': 'ITA', 'georgia': 'GEO', 'romania': 'ROM',
    'fiji': 'FIJ', 'spain': 'ESP', 'argentina': 'ARG', 'canada': 'CAN',
    'scotland': 'SCO', 'uruguay': 'URU', 'ireland': 'IRE', 'portugal': 'POR',
    'france': 'FRA', 'usa': 'USA', 'united states': 'USA', 'japan': 'JPN',
    'samoa': 'SAM', 'wales': 'WAL', 'zimbabwe': 'ZIM', 'england': 'ENG', 'tonga': 'TON',
}
CODE_ALIASES = {'JAP': 'JPN', 'TGA': 'TON'}


def canonical_code(value: str | None) -> str | None:
    if not value:
        return None
    code = value.strip().upper()
    return CODE_ALIASES.get(code, code)


def extract_rugbyboxes(text: str):
    pattern = re.compile(r'(?i)\{\{rugbybox\b')
    for match in pattern.finditer(text):
        depth = 1
        index = match.end()
        while index < len(text) - 1 and depth:
            pair = text[index:index + 2]
            if pair == '{{':
                depth += 1
                index += 2
            elif pair == '}}':
                depth -= 1
                index += 2
            else:
                index += 1
        if depth:
            raise ValueError(f'Unclosed rugbybox at character {match.start()}')
        yield match.start(), text[match.start():index]


def split_top_level(template: str) -> list[str]:
    body = template[2:-2]
    parts, start, index = [], 0, 0
    curly = square = 0
    while index < len(body):
        pair = body[index:index + 2]
        if pair == '{{':
            curly += 1
            index += 2
            continue
        if pair == '}}':
            curly -= 1
            index += 2
            continue
        if pair == '[[':
            square += 1
            index += 2
            continue
        if pair == ']]':
            square -= 1
            index += 2
            continue
        if body[index] == '|' and curly == 0 and square == 0:
            parts.append(body[start:index])
            start = index + 1
        index += 1
    parts.append(body[start:])
    return parts


def params_for(template: str) -> dict[str, str]:
    params = {}
    for part in split_top_level(template)[1:]:
        if '=' not in part:
            continue
        key, value = part.split('=', 1)
        params[key.strip().lower()] = value.strip()
    return params


def clean_text(value: str) -> str:
    value = re.sub(r'(?is)<ref\b[^>]*>.*?</ref>', '', value)
    value = re.sub(r'(?s)<!--.*?-->', '', value)
    previous = None
    while previous != value:
        previous = value
        value = re.sub(r'\[\[[^\]|]+\|([^\]]+)\]\]', r'\1', value)
        value = re.sub(r'\[\[([^\]]+)\]\]', r'\1', value)
    value = re.sub(r"'{2,5}", '', value)
    return re.sub(r'\s+', ' ', value).strip()


def team_slot(value: str) -> dict:
    match = re.search(r'(?i)\{\{\s*ru(?:-rt)?\s*\|\s*([^}|]+)', value)
    if match:
        code = canonical_code(match.group(1))
        return {'code': code, 'label': code, 'placeholder': False}
    label = clean_text(value)
    return {'code': None, 'label': label, 'placeholder': True}


def parse_kickoff(date_value: str, time_value: str) -> dict:
    date_text = clean_text(date_value)
    time_text = clean_text(time_value)
    date_match = re.search(r'(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})', date_text)
    time_match = re.search(r'\b(\d{1,2}):(\d{2})\b', time_text)
    offset_match = re.search(r'UTC\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?', time_text, re.I)
    if not date_match or not time_match or not offset_match:
        return {'local': None, 'utc': None, 'timestamp': None, 'rawDate': date_text, 'rawTime': time_text}
    day, month_name, year = date_match.groups()
    hour, minute = map(int, time_match.groups())
    sign, offset_hours, offset_minutes = offset_match.groups()
    offset = timedelta(hours=int(offset_hours), minutes=int(offset_minutes or 0))
    if sign == '-':
        offset = -offset
    local = datetime(int(year), MONTHS[month_name], int(day), hour, minute, tzinfo=timezone(offset))
    utc = local.astimezone(timezone.utc)
    return {
        'local': local.isoformat(),
        'utc': utc.isoformat(),
        'timestamp': int(utc.timestamp() * 1000),
        'rawDate': date_text,
        'rawTime': time_text,
    }


def parse_fixture(template: str, source_page: str, stage: str, order: int) -> dict:
    params = params_for(template)
    venue = clean_text(params.get('stadium', ''))
    venue_parts = [part.strip() for part in venue.rsplit(',', 1)]
    stadium = venue_parts[0]
    city = venue_parts[1] if len(venue_parts) == 2 else ''
    home = team_slot(params.get('team1', ''))
    away = team_slot(params.get('team2', ''))
    return {
        'source': 'wikipedia',
        'sourcePage': source_page,
        'sourceId': clean_text(params.get('id', f'{stage} {order}')),
        'stage': stage,
        'order': order,
        'home': home,
        'away': away,
        'kickoff': parse_kickoff(params.get('date', ''), params.get('time', '')),
        'stadium': stadium,
        'city': city,
        'scoreRaw': clean_text(params.get('score', '')),
    }


def parse_all() -> list[dict]:
    fixtures = []
    for pool in 'ABCDEF':
        page = f"2027 Men's Rugby World Cup Pool {pool}"
        text = (ROOT / f'rwc2027-pool-{pool}.wiki').read_text(encoding='utf-8')
        for order, (_, template) in enumerate(extract_rugbyboxes(text), 1):
            fixtures.append(parse_fixture(template, page, f'Pool {pool}', order))
    page = "2027 Rugby World Cup"
    text = (ROOT / '2027_Rugby_World_Cup.wiki').read_text(encoding='utf-8')
    for order, (start, template) in enumerate(extract_rugbyboxes(text), 1):
        headings = list(re.finditer(r'(?m)^===\s*(.+?)\s*===\s*$', text[:start]))
        stage = clean_text(headings[-1].group(1)) if headings else 'Knockout'
        fixtures.append(parse_fixture(template, page, stage, order))
    return fixtures


def provider_code(team: dict) -> str | None:
    for key in ['shortName', 'code', 'abbreviation']:
        code = canonical_code(team.get(key))
        if code in NAME_TO_CODE.values():
            return code
    return canonical_code(NAME_TO_CODE.get(team.get('name', '').strip().lower()))


def pair_key(home: str, away: str):
    return tuple(sorted([home, away]))


def fetch_pages() -> None:
    pages = {'2027_Rugby_World_Cup.wiki': '2027 Rugby World Cup'}
    for pool in 'ABCDEF':
        pages[f'rwc2027-pool-{pool}.wiki'] = f"2027 Men's Rugby World Cup Pool {pool}"
    ROOT.mkdir(parents=True, exist_ok=True)
    for filename, page in pages.items():
        query = urllib.parse.urlencode({
            'action': 'parse', 'page': page, 'prop': 'wikitext',
            'format': 'json', 'formatversion': '2',
        })
        request = urllib.request.Request(
            f'https://en.wikipedia.org/w/api.php?{query}',
            headers={'User-Agent': 'CoupePaparemborde/1.0 (private family fixture importer)'},
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            payload = json.load(response)
        wikitext = payload['parse']['wikitext']
        (ROOT / filename).write_text(wikitext, encoding='utf-8')
        print('FETCHED', page, len(wikitext))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache-dir', type=Path, required=True)
    parser.add_argument('--repo', type=Path, required=True)
    parser.add_argument('--fetch', action='store_true', help='Refresh wikitext from the MediaWiki API first')
    args = parser.parse_args()
    global ROOT, REPO
    ROOT = args.cache_dir
    REPO = args.repo
    if args.fetch:
        fetch_pages()

    fixtures = parse_all()
    pools = [f for f in fixtures if f['stage'].startswith('Pool ')]
    knockouts = [f for f in fixtures if not f['stage'].startswith('Pool ')]
    assert len(fixtures) == 52, len(fixtures)
    assert len(pools) == 36, len(pools)
    assert len(knockouts) == 16, len(knockouts)
    assert all(f['kickoff']['timestamp'] for f in fixtures), 'Missing kickoff'
    assert all(f['stadium'] for f in fixtures), 'Missing stadium'
    assert all(not f[side]['placeholder'] for f in pools for side in ['home', 'away'])
    assert all(f[side]['placeholder'] for f in knockouts for side in ['home', 'away'])

    provider_events = json.loads((ROOT / 'rwc2027-all.json').read_text(encoding='utf-8'))
    provider = {}
    for event in provider_events:
        home = provider_code(event.get('homeTeam', {}))
        away = provider_code(event.get('awayTeam', {}))
        provider[pair_key(home, away)] = {
            'id': event['id'], 'home': home, 'away': away,
            'timestamp': event['startTimestamp'] * 1000,
        }

    app_text = (REPO / 'src/data/rwc2027fixtures.js').read_text(encoding='utf-8')
    app = {}
    for block in re.findall(r'\{(.*?)\}', app_text, re.S):
        home_match = re.search(r"homeTeamCode:\s*'([^']+)'", block)
        away_match = re.search(r"awayTeamCode:\s*'([^']+)'", block)
        time_match = re.search(r'dateTimestamp:\s*(\d+)', block)
        if not home_match or not away_match or not time_match:
            continue
        home = canonical_code(home_match.group(1))
        away = canonical_code(away_match.group(1))
        app[pair_key(home, away)] = {
            'home': home, 'away': away, 'timestamp': int(time_match.group(1)),
        }

    comparisons = []
    for fixture in pools:
        home, away = fixture['home']['code'], fixture['away']['code']
        key = pair_key(home, away)
        other_provider = provider.get(key)
        other_app = app.get(key)
        comparisons.append({
            'sourceId': fixture['sourceId'],
            'wiki': {'home': home, 'away': away, 'timestamp': fixture['kickoff']['timestamp']},
            'provider': other_provider,
            'app': other_app,
            'providerOrientationMatches': other_provider and (other_provider['home'], other_provider['away']) == (home, away),
            'appOrientationMatches': other_app and (other_app['home'], other_app['away']) == (home, away),
            'providerDeltaMinutes': round((other_provider['timestamp'] - fixture['kickoff']['timestamp']) / 60000, 1) if other_provider else None,
            'appDeltaMinutes': round((other_app['timestamp'] - fixture['kickoff']['timestamp']) / 60000, 1) if other_app else None,
        })

    (ROOT / 'rwc2027-wikipedia-fixtures.json').write_text(json.dumps(fixtures, indent=2, ensure_ascii=False), encoding='utf-8')
    (ROOT / 'rwc2027-fixture-comparison.json').write_text(json.dumps(comparisons, indent=2, ensure_ascii=False), encoding='utf-8')
    print('PARSED', len(fixtures), 'POOLS', len(pools), 'KNOCKOUTS', len(knockouts))
    print('KICKOFFS_PARSED', sum(bool(f['kickoff']['timestamp']) for f in fixtures))
    print('KNOCKOUT_PLACEHOLDER_SLOTS', sum(f[side]['placeholder'] for f in knockouts for side in ['home', 'away']))
    print('PROVIDER_PAIRS', len(provider), 'APP_PAIRS', len(app))
    print('MISSING_PROVIDER', [c['sourceId'] for c in comparisons if not c['provider']])
    print('MISSING_APP', [c['sourceId'] for c in comparisons if not c['app']])
    print('ORIENTATION_MISMATCHES')
    for c in comparisons:
        if not c['providerOrientationMatches'] or not c['appOrientationMatches']:
            print(json.dumps(c, ensure_ascii=False))
    print('TIME_MISMATCHES')
    for c in comparisons:
        if c['providerDeltaMinutes'] or c['appDeltaMinutes']:
            print(json.dumps(c, ensure_ascii=False))
    print('KNOCKOUT_SAMPLE')
    for fixture in knockouts[:3]:
        print(json.dumps(fixture, ensure_ascii=False))


if __name__ == '__main__':
    main()
